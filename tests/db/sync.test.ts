import {afterAll,beforeAll,describe,expect,it,vi} from "vitest";
import {db} from "@/lib/db";
import {connectPrintify,selectShops,syncWorkspace,disconnect} from "@/services/integration";
import {PrintifyAdapter,ProviderError} from "@/services/printify/adapter";
const url=process.env.TEST_DATABASE_URL,tenantUrl=process.env.TEST_TENANT_DATABASE_URL;
const id="sync-test-"+crypto.randomUUID();
let workspaceId="",shopId="";
const raw={id:"provider-order-1",status:"in-production",created_at:new Date().toISOString(),sent_to_production_at:new Date().toISOString(),line_items:[],shipments:[]};
describe.runIf(!!url&&!!tenantUrl)("Printify synchronization using mock provider + real DB",()=>{
 beforeAll(async()=>{
  if(!url||!tenantUrl||!new URL(url).pathname.endsWith("_test"))throw Error("Disposable test DB required");
  vi.stubEnv("DATABASE_URL",url);vi.stubEnv("TENANT_DATABASE_URL",tenantUrl);vi.stubEnv("BETTER_AUTH_SECRET","local-sync-secret-abcdefghijklmnopqrstuvwxyz");vi.stubEnv("TOKEN_ENCRYPTION_KEY",Buffer.alloc(32,9).toString("base64"));vi.stubEnv("PRINTIFY_BETA_ENABLED","true");
  const user=await db().user.create({data:{id,name:"Fixture",email:id+"@example.invalid",emailVerified:true}});
  workspaceId=(await db().workspace.create({data:{ownerId:user.id,subscriptionStatus:"active"}})).id;
  vi.spyOn(PrintifyAdapter.prototype,"listShops").mockResolvedValue([{externalId:"shop-1",name:"Fixture shop"}]);
  const result=await connectPrintify(workspaceId,"synthetic-not-real-token",true);
  shopId=result.shops[0].id;
  await selectShops(workspaceId,[shopId]);
 });
 afterAll(async()=>{if(url&&workspaceId)await db().user.deleteMany({where:{id}});vi.restoreAllMocks();vi.unstubAllEnvs();});
 it("imports twice without duplicates and retains observed timeline",async()=>{
   vi.spyOn(PrintifyAdapter.prototype,"listOrders").mockResolvedValue({data:[raw],current_page:1,last_page:1});
   expect((await syncWorkspace(workspaceId)).imported).toBe(1);
   expect((await syncWorkspace(workspaceId)).imported).toBe(0);
   expect(await db().order.count({where:{workspaceId}})).toBe(1);
   expect(await db().observation.count({where:{order:{workspaceId}}})).toBe(1);
 });
 it("persists cooldown after 429 and blocks immediate retry",async()=>{
   vi.spyOn(PrintifyAdapter.prototype,"listOrders").mockRejectedValue(new ProviderError(429,120000));
   await expect(syncWorkspace(workspaceId)).rejects.toMatchObject({status:429});
   const i=await db().integration.findUniqueOrThrow({where:{workspaceId}});
   expect(i.failureCount).toBe(1);
   expect(+i.nextSyncAt!-Date.now()).toBeGreaterThan(110000);
   await expect(syncWorkspace(workspaceId)).rejects.toMatchObject({status:429});
   await db().integration.update({where:{workspaceId},data:{failureCount:0,nextSyncAt:new Date(0)}});
 });
 it("disconnect fences an in-flight response; no stale writes",async()=>{
   let release!:()=>void,started!:()=>void;
   const signal=new Promise<void>(r=>started=r);
   vi.spyOn(PrintifyAdapter.prototype,"listOrders").mockImplementation(async()=>{started();await new Promise<void>(r=>release=r);return {data:[{...raw,id:"stale-order"}],current_page:1,last_page:1};});
   const sync=syncWorkspace(workspaceId);
   const assertion=expect(sync).rejects.toMatchObject({status:409});
   await signal;
   await expect(syncWorkspace(workspaceId)).rejects.toMatchObject({status:409});
   await disconnect(workspaceId);
   release();
   await assertion;
   expect(await db().order.count({where:{workspaceId,externalId:"stale-order"}})).toBe(0);
   expect(await db().integration.findUnique({where:{workspaceId}})).toBeNull();
 });
});
