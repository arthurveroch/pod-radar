import Stripe from "stripe";
import {db,tenantTx,lockWorkspace} from "@/lib/db";
import {ApiError} from "@/lib/session";
import {consumeLimit} from "@/lib/rate-limit";
import {randomUUID} from "node:crypto";

export function billingConfigured(){
  const mode=process.env.BILLING_MODE;
  return !!((mode==="test"||mode==="live")&&process.env.STRIPE_SECRET_KEY?.startsWith("sk_"+mode+"_")&&process.env.STRIPE_PRICE_ID&&process.env.STRIPE_WEBHOOK_SECRET&&process.env.APP_URL);
}
function stripe(){if(!billingConfigured())throw new ApiError(503,"Billing is disabled or not configured.");return new Stripe(process.env.STRIPE_SECRET_KEY!,{timeout:8000,maxNetworkRetries:0});}
const manageable=new Set(["active","trialing","past_due","unpaid","incomplete","paused"]);
function forPrice(sub:Stripe.Subscription,workspaceId:string){return sub.metadata.workspaceId===workspaceId&&sub.items.data.some(item=>item.price.id===process.env.STRIPE_PRICE_ID);}
export async function checkout(workspaceId:string,email:string){
  const s=stripe(),base=process.env.APP_URL!,price=process.env.STRIPE_PRICE_ID!;
  await consumeLimit("checkout",workspaceId,6,3600000);
  // A durable attempt plus deterministic key prevents double sessions during concurrent retries.
  const reservation=await db().$transaction(async tx=>{
    await lockWorkspace(tx,workspaceId);
    const w=await tx.workspace.findUniqueOrThrow({where:{id:workspaceId}});
    if(manageable.has(w.subscriptionStatus)||w.subscriptionStatus==="billing_conflict")throw new ApiError(409,"Manage your existing subscription in the billing portal.");
    const old=await tx.checkoutAttempt.findUnique({where:{workspaceId}});
    if(old&&old.expiresAt>new Date())return {w,attempt:old};
    const expiresAt=new Date(Math.floor(Date.now()/1000)*1000+60*60000);
    const attempt=await tx.checkoutAttempt.upsert({where:{workspaceId},create:{workspaceId,attemptId:randomUUID(),expiresAt},update:{attemptId:randomUUID(),expiresAt,sessionId:null,url:null}});
    return {w,attempt};
  });
  const {w,attempt}=reservation;
  let customer=w.stripeCustomerId;
  if(!customer){
    customer=(await s.customers.create({email,metadata:{workspaceId}},{idempotencyKey:"pod-customer-"+workspaceId})).id;
    await db().workspace.update({where:{id:workspaceId},data:{stripeCustomerId:customer}});
  }
  // Recover a previously completed/created session before opening another.
  const subscriptions=await s.subscriptions.list({customer,status:"all",limit:100});
  if(subscriptions.has_more||subscriptions.data.some(sub=>forPrice(sub,workspaceId)&&manageable.has(sub.status)))throw new ApiError(409,"Existing subscription detected. Use the billing portal.");
  const sessions=await s.checkout.sessions.list({customer,status:"open",limit:100});
  if(sessions.has_more)throw new ApiError(409,"Review existing checkout sessions.");
  const open=sessions.data.find(x=>x.mode==="subscription"&&x.metadata?.workspaceId===workspaceId);
  if(open?.url)return {url:open.url};
  // Keep the same attempt/Stripe idempotency key when the previous network result is uncertain.
  if(attempt.sessionId){const previous=await s.checkout.sessions.retrieve(attempt.sessionId);if(previous.status==="open"&&previous.url)return {url:previous.url};throw new ApiError(409,"Checkout already used or expired. Wait for synchronization.");}
  if(+attempt.expiresAt-Date.now()<31*60000)throw new ApiError(409,"Previous checkout is expiring. Try again after it expires.");
  const session=await s.checkout.sessions.create({customer,mode:"subscription",line_items:[{price,quantity:1}],success_url:base+"/app/billing?checkout=success",cancel_url:base+"/app/billing",expires_at:Math.floor(+attempt.expiresAt/1000),metadata:{workspaceId},subscription_data:{metadata:{workspaceId}}},{idempotencyKey:"pod-checkout-"+attempt.attemptId});
  await db().checkoutAttempt.updateMany({where:{workspaceId,attemptId:attempt.attemptId},data:{sessionId:session.id,url:session.url}});
  return {url:session.url};
}
export async function portal(workspaceId:string){
  const s=stripe();await consumeLimit("portal",workspaceId,10,3600000);
  const w=await tenantTx(workspaceId,tx=>tx.workspace.findUniqueOrThrow({where:{id:workspaceId}}));
  if(!w.stripeCustomerId)throw new ApiError(422,"No billing customer.");
  return {url:(await s.billingPortal.sessions.create({customer:w.stripeCustomerId,return_url:process.env.APP_URL+"/app/billing"})).url};
}
export async function stripeWebhook(raw:string,signature:string){
  const s=stripe();
  let event:Stripe.Event;try{event=s.webhooks.constructEvent(raw,signature,process.env.STRIPE_WEBHOOK_SECRET!);}catch{throw new ApiError(400,"Invalid signature.");}
  if(event.livemode!==(process.env.BILLING_MODE==="live"))throw new ApiError(400,"Unexpected Stripe mode.");
  if(!["customer.subscription.created","customer.subscription.updated","customer.subscription.deleted"].includes(event.type))return;
  const sub=event.data.object as Stripe.Subscription,customer=typeof sub.customer==="string"?sub.customer:sub.customer.id;
  const workspace=await db().workspace.findUnique({where:{stripeCustomerId:customer}});
  if(!workspace||sub.metadata.workspaceId!==workspace.id)return;
  // Serialize reconciliation and read current Stripe truth rather than trusting event ordering.
  // Read-only Stripe request inside this bounded control-plane transaction; rollback on failure.
  await db().$transaction(async tx=>{
    await lockWorkspace(tx,workspace.id);
    const inserted=await tx.stripeEvent.createMany({data:[{id:event.id}],skipDuplicates:true});if(!inserted.count)return;
    const locked=await tx.workspace.findUniqueOrThrow({where:{id:workspace.id}});
    if(locked.stripeCustomerId!==customer)throw new ApiError(409,"Billing customer changed.");
    const current=await s.subscriptions.list({customer,status:"all",limit:100});
    if(current.has_more)throw new ApiError(503,"Subscription reconciliation requires review.");
    const candidates=current.data.filter(x=>forPrice(x,workspace.id)&&manageable.has(x.status));
    const status=candidates.length>1?"billing_conflict":candidates[0]?.status??"free";
    const currentId=candidates.length===1?candidates[0].id:null;
    await tx.workspace.update({where:{id:workspace.id},data:{stripeSubscriptionId:currentId,subscriptionStatus:status,stripeEventAt:BigInt(event.created)}});
    if(currentId)await tx.checkoutAttempt.deleteMany({where:{workspaceId:workspace.id}});
    // A changed entitlement invalidates in-flight sync and starts a fresh plan-aware pass.
    if(status!==locked.subscriptionStatus)await tx.integration.updateMany({where:{workspaceId:workspace.id},data:{leaseToken:null,leaseUntil:null,nextSyncAt:new Date()}});
  },{timeout:15000});
}
