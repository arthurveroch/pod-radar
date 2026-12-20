import {afterAll,beforeAll,describe,expect,it,vi} from "vitest";
import {db,tenantTx} from "@/lib/db";
import {consumeLimit} from "@/lib/rate-limit";
import {claimAction} from "@/services/claims";
const url=process.env.TEST_DATABASE_URL;
const tenantUrl=process.env.TEST_TENANT_DATABASE_URL;
const prefix="test-"+crypto.randomUUID();
let wa="",wb="",orderB="",incidentB="";
describe.runIf(!!url&&!!tenantUrl)("PostgreSQL tenant data-plane",()=>{
 beforeAll(async()=>{
   if(!url||!tenantUrl||!new URL(url).pathname.endsWith("_test"))throw Error("Use a disposable _test database");
   vi.stubEnv("DATABASE_URL",url);vi.stubEnv("TENANT_DATABASE_URL",tenantUrl);vi.stubEnv("BETTER_AUTH_SECRET","test-only-secret-with-sufficient-length-abcdef");
   const p=db();
   for(const name of ["a","b"]){
     const u=await p.user.create({data:{id:prefix+name,name,email:prefix+name+"@example.invalid",emailVerified:true}});
     const w=await p.workspace.create({data:{ownerId:u.id}});
     const shop=await p.shop.create({data:{workspaceId:w.id,name,externalId:name}});
     const order=await p.order.create({data:{workspaceId:w.id,shopId:shop.id,externalId:name,label:name,status:"production",sourceStatus:"in-production",observedAt:new Date(),items:[]}});
     const incident=await p.incident.create({data:{workspaceId:w.id,orderId:order.id,kind:"production_delay",code:"INC-001",severity:"warning",ruleVersion:"test",evidence:"Fixture"}});
     if(name==="a")wa=w.id;else{wb=w.id;orderB=order.id;incidentB=incident.id;}
   }
 });
 afterAll(async()=>{if(url&&wa){await db().user.deleteMany({where:{id:{in:[prefix+"a",prefix+"b"]}}});}vi.unstubAllEnvs();});
 it("filters unscoped reads and rejects cross-tenant writes with known ID",async()=>{
   const all=await tenantTx(wa,tx=>tx.order.findMany());
   expect(all).toHaveLength(1);
   expect(all[0].workspaceId).toBe(wa);
   expect(await tenantTx(wa,tx=>tx.order.findUnique({where:{id:orderB}}))).toBeNull();
   expect(await tenantTx(wa,tx=>tx.order.updateMany({where:{id:orderB},data:{label:"changed"}}))).toEqual({count:0});
   await expect(tenantTx(wa,tx=>tx.order.create({data:{workspaceId:wb,shopId:"arbitrary",externalId:"x",label:"x",status:"unknown",sourceStatus:"unknown",observedAt:new Date(),items:[]}}))).rejects.toThrow();
   await expect(claimAction(wa,prefix+"a",{action:"prepare",incidentId:incidentB})).rejects.toMatchObject({status:404});
 });
 it("rejects cross-tenant foreign relation even with own workspace ID",async()=>{
   await expect(tenantTx(wa,tx=>tx.incident.create({data:{workspaceId:wa,orderId:orderB,kind:"mismatch",code:"x",severity:"warning",evidence:"x",ruleVersion:"test"}}))).rejects.toThrow();
 });
 it("keeps context isolated on pooled connections",async()=>{
   const result=await Promise.all([tenantTx(wa,tx=>tx.workspace.findMany()),tenantTx(wb,tx=>tx.workspace.findMany())]);
   expect(result.map(r=>r.map(w=>w.id))).toEqual([[wa],[wb]]);
 });
 it("atomically caps concurrent requests",async()=>{
   const results=await Promise.allSettled(Array.from({length:10},()=>consumeLimit("db-test",prefix,3,60000)));
   expect(results.filter(x=>x.status==="fulfilled")).toHaveLength(3);
   expect(results.filter(x=>x.status==="rejected")).toHaveLength(7);
 });
});
