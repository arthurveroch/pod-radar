import {afterAll,beforeAll,describe,expect,it,vi} from "vitest";
import Stripe from "stripe";
import {stripeWebhook,billingConfigured} from "@/services/billing";
import {db} from "@/lib/db";
const {list}=vi.hoisted(()=>({list:vi.fn()}));
vi.mock("stripe",async importOriginal=>{
 const original=await importOriginal<typeof import("stripe")>();
 return {default:class extends original.default {
   constructor(...args:ConstructorParameters<typeof original.default>){super(...args);Object.assign(this.subscriptions,{list});}
 }};
});
const url=process.env.TEST_DATABASE_URL;
const id="billing-test-"+crypto.randomUUID();
const secret="whsec_local_fixture_only";
const price="price_local_fixture";
let workspaceId="";
const customer="cus_"+id;
const sub=(status:string)=>({id:"sub_fixture",customer,status,metadata:{workspaceId},items:{data:[{price:{id:price}}]}});
function signed(eventId:string,created:number,status:string){
 const raw=JSON.stringify({id:eventId,type:"customer.subscription.updated",created,livemode:false,data:{object:sub(status)}});
 const signature=new Stripe("sk_test_local_fixture").webhooks.generateTestHeaderString({payload:raw,secret});
 return {raw,signature};
}
describe.runIf(!!url)("Stripe webhook reconciliation (signed fixture and mocked Stripe API)",()=>{
 beforeAll(async()=>{
   if(!url||!new URL(url).pathname.endsWith("_test"))throw Error("Disposable DB required");
   vi.stubEnv("DATABASE_URL",url);vi.stubEnv("BILLING_MODE","test");vi.stubEnv("STRIPE_SECRET_KEY","sk_test_local_fixture");vi.stubEnv("STRIPE_WEBHOOK_SECRET",secret);vi.stubEnv("STRIPE_PRICE_ID",price);vi.stubEnv("APP_URL","http://localhost:3000");
   await db().user.create({data:{id,name:"Fixture",email:id+"@example.invalid",emailVerified:true}});
   workspaceId=(await db().workspace.create({data:{ownerId:id,stripeCustomerId:customer}})).id;
 });
 afterAll(async()=>{if(url&&workspaceId){await db().stripeEvent.deleteMany({where:{id:{startsWith:id}}});await db().user.deleteMany({where:{id}});}vi.unstubAllEnvs();});
 it("rejects bad signatures and applies current Stripe state only once",async()=>{
   expect(billingConfigured()).toBe(true);
   const e=signed(id+"-first",200,"active");
   await expect(stripeWebhook(e.raw,"bad")).rejects.toMatchObject({status:400});
   list.mockResolvedValue({data:[sub("active")],has_more:false});
   await stripeWebhook(e.raw,e.signature);await stripeWebhook(e.raw,e.signature);
   expect(list).toHaveBeenCalledTimes(1);
   expect((await db().workspace.findUniqueOrThrow({where:{id:workspaceId}})).subscriptionStatus).toBe("active");
 });
 it("older delivered event cannot restore an obsolete subscription state",async()=>{
   const e=signed(id+"-old",100,"active");
   list.mockResolvedValue({data:[sub("canceled")],has_more:false});
   await stripeWebhook(e.raw,e.signature);
   expect((await db().workspace.findUniqueOrThrow({where:{id:workspaceId}})).subscriptionStatus).toBe("free");
 });
});
