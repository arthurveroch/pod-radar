import {tenantTx,lockWorkspace} from "@/lib/db";
import {encryptToken,decryptToken} from "@/lib/crypto";
import {ApiError} from "@/lib/session";
import {PrintifyAdapter,ProviderError,normalizeOrder} from "./printify/adapter";
import {syncDelayMs} from "./printify/retry";
import {evaluate} from "./rules";
import {randomUUID} from "node:crypto";
import {consumeLimit} from "@/lib/rate-limit";

const freeLimit=250, proLimit=1000;
const paid=(status:string)=>["active","trialing"].includes(status);
const MAX_PAGES=5, LEASE_MS=120000;
function enabled(){if(process.env.PRINTIFY_BETA_ENABLED!=="true")throw new ApiError(403,"Live Printify connection is disabled pending private-beta authorization. Try the demo.");}
export async function connectPrintify(workspaceId:string,token:string,consent:boolean){
  enabled();
  if(!consent)throw new ApiError(422,"Confirm you are authorized to connect this account.");
  await consumeLimit("connect",workspaceId,5,3600000);
  let shops;
  try{shops=await new PrintifyAdapter(token).listShops();}catch(e){if(e instanceof ProviderError)throw new ApiError(e.status===401||e.status===403?422:503,e.message);throw new ApiError(502,"Unexpected Printify response.");}
  return tenantTx(workspaceId,async tx=>{
    await lockWorkspace(tx,workspaceId);
    const now=new Date();
    const encryptedToken=encryptToken(token,workspaceId);
    await tx.workspace.update({where:{id:workspaceId},data:{betaAcceptedAt:now}});
    // Invalidate every prior lease, even if a fetch is still in flight.
    await tx.integration.upsert({where:{workspaceId},create:{workspaceId,encryptedToken,nextSyncAt:now},update:{encryptedToken,status:"connected",leaseUntil:null,leaseToken:null,lastError:null,lastAttemptAt:null,nextSyncAt:now,failureCount:0}});
    await tx.shop.updateMany({where:{workspaceId},data:{selected:false,available:false,cursor:1}});
    for(const shop of shops)await tx.shop.upsert({where:{workspaceId_externalId:{workspaceId,externalId:shop.externalId}},create:{workspaceId,...shop},update:{name:shop.name,available:true}});
    await tx.auditLog.create({data:{workspaceId,actor:"merchant",action:"printify.connected",entityId:workspaceId}});
    return {shops:await tx.shop.findMany({where:{workspaceId,available:true},select:{id:true,name:true,selected:true}})};
  });
}
export async function selectShops(workspaceId:string,ids:string[]){
  return tenantTx(workspaceId,async tx=>{
    await lockWorkspace(tx,workspaceId);
    const w=await tx.workspace.findUniqueOrThrow({where:{id:workspaceId}});
    const integration=await tx.integration.findUnique({where:{workspaceId}});
    if(!integration)throw new ApiError(422,"Connect Printify first.");
    if(ids.length>(paid(w.subscriptionStatus)?3:1)||new Set(ids).size!==ids.length)throw new ApiError(422,"Shop limit exceeded or duplicate selection.");
    const found=await tx.shop.count({where:{workspaceId,available:true,id:{in:ids}}});
    if(found!==ids.length)throw new ApiError(404,"Shop not found.");
    await tx.shop.updateMany({where:{workspaceId},data:{selected:false}});
    await tx.shop.updateMany({where:{workspaceId,available:true,id:{in:ids}},data:{selected:true}});
    await tx.integration.update({where:{workspaceId},data:{leaseToken:null,leaseUntil:null,nextSyncAt:new Date(),status:"connected"}});
    return {ok:true};
  });
}
export async function disconnect(workspaceId:string){
  return tenantTx(workspaceId,async tx=>{
    await lockWorkspace(tx,workspaceId);
    await tx.integration.deleteMany({where:{workspaceId}});
    await tx.shop.updateMany({where:{workspaceId},data:{selected:false,available:false}});
    await tx.auditLog.create({data:{workspaceId,actor:"merchant",action:"printify.disconnected",entityId:workspaceId}});
    return {ok:true};
  });
}
export async function syncWorkspace(workspaceId:string,manual=false){
  enabled();
  const now=new Date(), cutoff=new Date(+now-90*86400000), leaseToken=randomUUID();
  const startMonth=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));
  const acquired=await tenantTx(workspaceId,async tx=>{
    await lockWorkspace(tx,workspaceId);
    const integration=await tx.integration.findUnique({where:{workspaceId}});
    if(!integration)throw new ApiError(422,"Connect Printify first.");
    if(integration.status==="reauthorize")throw new ApiError(422,"Reconnect Printify.");
    if(integration.leaseUntil&&integration.leaseUntil>now)throw new ApiError(409,"Sync already running.");
    if(integration.failureCount>0&&integration.nextSyncAt&&integration.nextSyncAt>now)throw new ApiError(429,"Provider cooldown active. Try later.");
    if(manual&&integration.lastAttemptAt&&+now-+integration.lastAttemptAt<60000)throw new ApiError(429,"Wait one minute before refreshing.");
    const w=await tx.workspace.findUniqueOrThrow({where:{id:workspaceId}});
    const pro=paid(w.subscriptionStatus);
    const shops=await tx.shop.findMany({where:{workspaceId,selected:true,available:true},orderBy:[{lastSyncAt:{sort:"asc",nulls:"first"}},{id:"asc"}],take:pro?3:1});
    if(!shops.length)throw new ApiError(422,"Select a shop first.");
    await tx.integration.update({where:{workspaceId},data:{leaseToken,leaseUntil:new Date(+now+LEASE_MS),lastAttemptAt:now,status:"importing"}});
    return {integration,shops,pro};
  });
  let imported=0,quotaReached=false,more=false,budget=MAX_PAGES;
  try{
    const adapter=new PrintifyAdapter(decryptToken(acquired.integration.encryptedToken,workspaceId));
    for(const shop of acquired.shops){
      if(!acquired.pro&&shop.auditComplete)continue;
      if(budget===0){more=true;break;}
      // Fairness: with multiple stores, reserve one page per store before the next batch.
      const perShop=acquired.shops.length>1?1:MAX_PAGES;
      for(let page=shop.cursor,n=0;n<perShop&&budget>0;n++,page++,budget--){
        const response=await adapter.listOrders(shop.externalId,page);
        if(response.current_page!==page||response.data.length>10||response.last_page<page&&response.data.length)throw new ProviderError(502);
        const observedAt=new Date();
        const currency=/^(USD|EUR|GBP|CAD|AUD)$/.test(process.env.PRINTIFY_BILLING_CURRENCY??"")?process.env.PRINTIFY_BILLING_CURRENCY!:null;
        const normalized=response.data.map(raw=>normalizeOrder(raw,observedAt,currency));
        const result=await tenantTx(workspaceId,async tx=>{
          await lockWorkspace(tx,workspaceId);
          const active=await tx.integration.findFirst({where:{workspaceId,leaseToken,leaseUntil:{gt:new Date()}}});
          const selected=await tx.shop.findFirst({where:{id:shop.id,workspaceId,selected:true,available:true}});
          const w=await tx.workspace.findUniqueOrThrow({where:{id:workspaceId}});
          if(!active||!selected||paid(w.subscriptionStatus)!==acquired.pro)throw new ApiError(409,"Connection or subscription changed during sync.");
          let count=await tx.order.count({where:{workspaceId,...(acquired.pro?{importedAt:{gte:startMonth}}:{})}});
          let added=0,limited=false;
          const limit=acquired.pro?proLimit:freeLimit;
          for(const orderData of normalized){
            const existing=await tx.order.findUnique({where:{shopId_externalId:{shopId:shop.id,externalId:orderData.externalId}}});
            if(!existing&&orderData.createdAt&&orderData.createdAt<cutoff)continue;
            if(!existing&&count>=limit){limited=true;continue;}
            const statusSince=existing&&existing.sourceStatus===orderData.sourceStatus?existing.statusSince??existing.observedAt:observedAt;
            const data={...orderData,statusSince};
            const order=await tx.order.upsert({where:{shopId_externalId:{shopId:shop.id,externalId:orderData.externalId}},create:{workspaceId,shopId:shop.id,...data},update:data});
            if(!existing){count++;added++;}
            if(!existing||existing.sourceStatus!==order.sourceStatus)await tx.observation.create({data:{orderId:order.id,status:order.sourceStatus,observedAt}});
            const findings=evaluate(data,observedAt);
            for(const f of findings){
              const prior=await tx.incident.findUnique({where:{orderId_kind:{orderId:order.id,kind:f.kind}}});
              const incident=await tx.incident.upsert({where:{orderId_kind:{orderId:order.id,kind:f.kind}},create:{workspaceId,orderId:order.id,...f},update:{...f,...(prior?.state==="resolved"?{state:"detected"}:{})}});
              if(!prior||prior.severity!==f.severity||prior.state==="resolved")await tx.auditLog.create({data:{workspaceId,actor:"rule-engine",action:"incident.detected",entityId:incident.id,details:f.code}});
              if(f.severity==="critical"&&prior?.severity!=="critical"&&w.alertEmail)await tx.notification.upsert({where:{workspaceId_eventKey:{workspaceId,eventKey:"critical:"+incident.id}},create:{workspaceId,eventKey:"critical:"+incident.id,subject:"Critical POD order incident",body:"Review the flagged incident in POD Radar: "+(process.env.APP_URL??"http://localhost:3000")+"/app/incidents/"+incident.id},update:{}});
            }
            if(data.status!=="unknown")await tx.incident.updateMany({where:{workspaceId,orderId:order.id,state:"detected",kind:{notIn:findings.map(f=>f.kind)}},data:{state:"resolved"}});
          }
          const done=page>=response.last_page||!response.data.length||(!acquired.pro&&limited);
          await tx.shop.update({where:{id:shop.id},data:{cursor:done?1:page+1,auditComplete:done,lastSyncAt:observedAt}});
          await tx.integration.update({where:{workspaceId},data:{leaseUntil:new Date(Date.now()+LEASE_MS)}});
          return {done,added,limited};
        });
        imported+=result.added;quotaReached ||= result.limited;
        if(result.done){budget--;break;}
        if(n===perShop-1||budget===1)more=true;
      }
    }
    await tenantTx(workspaceId,async tx=>{
      await lockWorkspace(tx,workspaceId);
      const updated=await tx.integration.updateMany({where:{workspaceId,leaseToken},data:{status:quotaReached?"quota_reached":more?"importing":acquired.pro?"connected":"audit_complete",lastSyncAt:new Date(),lastError:null,leaseToken:null,leaseUntil:null,failureCount:0,nextSyncAt:new Date(Date.now()+(more?60000:15*60000))}});
      if(!updated.count)throw new ApiError(409,"Connection changed during sync.");
    });
    return {imported,more,quotaReached};
  }catch(e){
    const provider=e instanceof ProviderError?e:null;
    const message=provider?.message??"Sync interrupted. Retry to resume from the last completed page.";
    const failures=acquired.integration.failureCount+1;
    await tenantTx(workspaceId,async tx=>{
      await lockWorkspace(tx,workspaceId);
      await tx.integration.updateMany({where:{workspaceId,leaseToken},data:{status:provider&&[401,403].includes(provider.status)?"reauthorize":"error",lastError:message,leaseToken:null,leaseUntil:null,failureCount:failures,nextSyncAt:new Date(Date.now()+syncDelayMs(failures,provider?.status??503,provider?.retryAfter??null))}});
    });
    if(e instanceof ApiError)throw e;
    throw new ApiError(provider?.status===429?429:503,message);
  }
}
