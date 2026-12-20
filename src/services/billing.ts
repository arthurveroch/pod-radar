import Stripe from "stripe";
import {db} from "@/lib/db";
import {ApiError} from "@/lib/session";
function stripe(){if(!process.env.STRIPE_SECRET_KEY)throw new ApiError(503,"Billing is not configured.");return new Stripe(process.env.STRIPE_SECRET_KEY);}
export async function checkout(workspaceId:string,email:string){
  if(!process.env.STRIPE_PRICE_ID||!process.env.APP_URL)throw new ApiError(503,"Billing is not configured.");
  const w=await db().workspace.findUniqueOrThrow({where:{id:workspaceId}});
  const s=stripe();
  if(["active","trialing","past_due"].includes(w.subscriptionStatus))throw new ApiError(409,"Manage your existing subscription in the billing portal.");
  let customer=w.stripeCustomerId;
  if(!customer){customer=(await s.customers.create({email,metadata:{workspaceId}},{idempotencyKey:"pod-customer-"+workspaceId})).id;await db().workspace.update({where:{id:workspaceId},data:{stripeCustomerId:customer}});}
  const session=await s.checkout.sessions.create({customer,mode:"subscription",line_items:[{price:process.env.STRIPE_PRICE_ID,quantity:1}],success_url:process.env.APP_URL+"/app/billing?checkout=success",cancel_url:process.env.APP_URL+"/app/billing",subscription_data:{metadata:{workspaceId}}},{idempotencyKey:"checkout-"+workspaceId+"-"+Math.floor(Date.now()/300000)});
  return {url:session.url};
}
export async function portal(workspaceId:string){const w=await db().workspace.findUniqueOrThrow({where:{id:workspaceId}});if(!w.stripeCustomerId||!process.env.APP_URL)throw new ApiError(422,"No billing customer.");return {url:(await stripe().billingPortal.sessions.create({customer:w.stripeCustomerId,return_url:process.env.APP_URL+"/app/billing"})).url};}
export async function stripeWebhook(raw:string,signature:string){
  if(!process.env.STRIPE_WEBHOOK_SECRET)throw new ApiError(503,"Webhook not configured.");
  let event:Stripe.Event;try{event=stripe().webhooks.constructEvent(raw,signature,process.env.STRIPE_WEBHOOK_SECRET);}catch{throw new ApiError(400,"Invalid signature.");}
  if(!["customer.subscription.created","customer.subscription.updated","customer.subscription.deleted"].includes(event.type))return;
  const sub=event.data.object as Stripe.Subscription,customer=typeof sub.customer==="string"?sub.customer:sub.customer.id;
  await db().$transaction(async tx=>{
    const insert=await tx.stripeEvent.createMany({data:[{id:event.id}],skipDuplicates:true});if(!insert.count)return;
    const workspace=await tx.workspace.findUnique({where:{stripeCustomerId:customer}});
    if(!workspace||sub.metadata.workspaceId!==workspace.id)return;
    if(workspace.stripeSubscriptionId&&workspace.stripeSubscriptionId!==sub.id&&event.type==="customer.subscription.deleted")return;
    if(BigInt(event.created)<workspace.stripeEventAt)return;
    const status=sub.items.data.some(item=>item.price.id===process.env.STRIPE_PRICE_ID)?sub.status:"free";
    await tx.workspace.update({where:{id:workspace.id},data:{stripeSubscriptionId:sub.id,subscriptionStatus:status,stripeEventAt:BigInt(event.created)}});
  });
}
