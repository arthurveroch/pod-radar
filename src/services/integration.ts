import {db} from "@/lib/db";
import {encryptToken,decryptToken} from "@/lib/crypto";
import {ApiError} from "@/lib/session";
import {PrintifyAdapter,ProviderError,normalizeOrder} from "./printify/adapter";
import {evaluate} from "./rules";
const freeLimit=250, proLimit=1000;
const paid=(status:string)=>["active","trialing"].includes(status);
export async function connectPrintify(workspaceId:string,token:string){
  if(process.env.PRINTIFY_BETA_ENABLED!=="true")throw new ApiError(403,"Live Printify connection is disabled pending private-beta authorization. Try the demo.");
  let shops;
  try{shops=await new PrintifyAdapter(token).listShops();}catch(e){if(e instanceof ProviderError)throw new ApiError(e.status===401||e.status===403?422:503,e.message);throw e;}
  await db().$transaction(async tx=>{
    await tx.integration.upsert({where:{workspaceId},create:{workspaceId,encryptedToken:encryptToken(token,workspaceId)},update:{encryptedToken:encryptToken(token,workspaceId),status:"connected",lastError:null}});
    await tx.shop.updateMany({where:{workspaceId,externalId:{notIn:shops.map(s=>s.externalId)}},data:{selected:false}});
    for(const shop of shops)await tx.shop.upsert({where:{workspaceId_externalId:{workspaceId,externalId:shop.externalId}},create:{workspaceId,...shop},update:{name:shop.name}});
    await tx.auditLog.create({data:{workspaceId,actor:"merchant",action:"printify.connected",entityId:workspaceId}});
  });
  return {shops:await db().shop.findMany({where:{workspaceId},select:{id:true,name:true,selected:true}})};
}
export async function selectShops(workspaceId:string,ids:string[]){
  const w=await db().workspace.findUniqueOrThrow({where:{id:workspaceId}});
  if(ids.length>(paid(w.subscriptionStatus)?3:1))throw new ApiError(422,"Shop limit exceeded.");
  const found=await db().shop.count({where:{workspaceId,id:{in:ids}}});
  if(found!==ids.length)throw new ApiError(404,"Shop not found.");
  await db().$transaction([db().shop.updateMany({where:{workspaceId},data:{selected:false}}),db().shop.updateMany({where:{workspaceId,id:{in:ids}},data:{selected:true}})]);
  return {ok:true};
}
export async function disconnect(workspaceId:string){
  await db().$transaction([db().integration.deleteMany({where:{workspaceId}}),db().shop.updateMany({where:{workspaceId},data:{selected:false}}),db().auditLog.create({data:{workspaceId,actor:"merchant",action:"printify.disconnected",entityId:workspaceId}})]);
  return {ok:true};
}
export async function syncWorkspace(workspaceId:string, manual=false){
  if(process.env.PRINTIFY_BETA_ENABLED!=="true")throw new ApiError(403,"Live sync disabled.");
  const p=db(),now=new Date(), cutoff=new Date(now.getTime()-90*86400000);
  const integration=await p.integration.findUnique({where:{workspaceId}});
  if(!integration)throw new ApiError(422,"Connect Printify first.");
  const w=await p.workspace.findUniqueOrThrow({where:{id:workspaceId}});
  if(manual&&integration.lastAttemptAt&&now.getTime()-integration.lastAttemptAt.getTime()<60000)throw new ApiError(429,"Wait one minute before refreshing.");
  const lease=new Date(now.getTime()+10*60000);
  const acquired=await p.integration.updateMany({where:{id:integration.id,OR:[{leaseUntil:null},{leaseUntil:{lt:now}}]},data:{leaseUntil:lease,lastAttemptAt:now}});
  if(!acquired.count)throw new ApiError(409,"Sync already running.");
  let imported=0,quotaReached=false,more=false;
  try{
    const adapter=new PrintifyAdapter(decryptToken(integration.encryptedToken,workspaceId));
    const pro=paid(w.subscriptionStatus), limit=pro?proLimit:freeLimit;
    const startMonth=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));
    let count=await p.order.count({where:{workspaceId,...(pro?{createdAt:{gte:startMonth}}:{})}});
    const shops=await p.shop.findMany({where:{workspaceId,selected:true},orderBy:{id:"asc"},take:pro?3:1});
    for(const shop of shops){
      if(!pro && shop.auditComplete)continue;
      let page=shop.cursor;
      for(let budget=0;budget<5;budget++,page++){
        const response=await adapter.listOrders(shop.externalId,page);
        let done=page>=response.last_page||!response.data.length;
        for(const raw of response.data){
          const currency=/^(USD|EUR|GBP|CAD|AUD)$/.test(process.env.PRINTIFY_BILLING_CURRENCY??"")?process.env.PRINTIFY_BILLING_CURRENCY!:null;
          const normalized=normalizeOrder(raw,now,currency);
          if(normalized.createdAt&&normalized.createdAt<cutoff)continue;
          await p.$transaction(async tx=>{
            // Recheck the lease and shop selection inside each write transaction.
            const active=await tx.integration.findFirst({where:{id:integration.id,workspaceId,leaseUntil:lease}});
            const selected=await tx.shop.findFirst({where:{id:shop.id,workspaceId,selected:true}});
            if(!active||!selected)throw new ApiError(409,"Connection changed during sync.");
            const existing=await tx.order.findUnique({where:{shopId_externalId:{shopId:shop.id,externalId:normalized.externalId}}});
            if(!existing&&count>=limit){quotaReached=true;return;}
            const statusSince=existing&&existing.sourceStatus===normalized.sourceStatus?existing.statusSince??existing.observedAt:now;
            const data={...normalized,statusSince};
            const order=await tx.order.upsert({where:{shopId_externalId:{shopId:shop.id,externalId:normalized.externalId}},create:{workspaceId,shopId:shop.id,...data},update:data});
            if(!existing){if(!pro||!normalized.createdAt||normalized.createdAt>=startMonth)count++;imported++;}
            if(!existing||existing.sourceStatus!==order.sourceStatus)await tx.observation.create({data:{orderId:order.id,status:order.sourceStatus,observedAt:now}});
            const findings=evaluate(data,now);
            for(const f of findings){
              const prior=await tx.incident.findUnique({where:{orderId_kind:{orderId:order.id,kind:f.kind}}});
              const incident=await tx.incident.upsert({where:{orderId_kind:{orderId:order.id,kind:f.kind}},create:{workspaceId,orderId:order.id,...f},update:{...f,...(prior?.state==="resolved"?{state:"detected"}:{})}});
              if(!prior||prior.severity!==f.severity||prior.state==="resolved")await tx.auditLog.create({data:{workspaceId,actor:"rule-engine",action:"incident.detected",entityId:incident.id,details:f.code}});
              if(f.severity==="critical"&&prior?.severity!=="critical"&&w.alertEmail)await tx.notification.upsert({where:{workspaceId_eventKey:{workspaceId,eventKey:"critical:"+incident.id}},create:{workspaceId,eventKey:"critical:"+incident.id,subject:"Critical POD order incident",body:"Review the flagged incident in POD Radar: "+(process.env.APP_URL??"http://localhost:3000")+"/app/incidents/"+incident.id},update:{}});
            }
            if(data.status!=="unknown")await tx.incident.updateMany({where:{workspaceId,orderId:order.id,state:"detected",kind:{notIn:findings.map(f=>f.kind)}},data:{state:"resolved"}});
          });
        }
        if(quotaReached)done=true;
        await p.shop.updateMany({where:{id:shop.id,workspaceId,selected:true},data:{cursor:done?1:page+1,auditComplete:done,lastSyncAt:now}});
        if(done)break;
        if(budget===4)more=true;
      }
    }
    await p.integration.updateMany({where:{id:integration.id,leaseUntil:lease},data:{status:quotaReached?"quota_reached":more?"importing":"connected",lastSyncAt:now,lastError:null,leaseUntil:null}});
    return {imported,more,quotaReached};
  }catch(e){
    const message=e instanceof ProviderError?e.message:"Sync interrupted. Retry to resume from the last completed page.";
    await p.integration.updateMany({where:{id:integration.id,leaseUntil:lease},data:{status:"error",lastError:message,leaseUntil:null}});
    throw new ApiError(503,message);
  }
}
