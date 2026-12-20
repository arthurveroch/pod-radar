import {tenantTx} from "@/lib/db";
import type {DashboardData} from "./order";
export async function loadDashboard(workspaceId:string):Promise<DashboardData>{
  return tenantTx(workspaceId, async p=>{
  const [shops,orders,incidents,claims,integration,workspace]=await Promise.all([
    p.shop.findMany({where:{workspaceId},select:{id:true,name:true,selected:true,available:true}}),
    p.order.findMany({where:{workspaceId},include:{shop:true},orderBy:{createdAt:"desc"}}),
    p.incident.findMany({where:{workspaceId},include:{order:{include:{shop:true}}},orderBy:{detectedAt:"desc"}}),
    p.claim.findMany({where:{workspaceId},include:{incident:{include:{order:true}}},orderBy:{createdAt:"desc"}}),
    p.integration.findUnique({where:{workspaceId},select:{status:true,lastSyncAt:true,lastError:true}}),
    p.workspace.findUniqueOrThrow({where:{id:workspaceId},select:{subscriptionStatus:true}}),
  ]);
  return {shops,orders:orders.map(o=>({id:o.id,label:o.label,shop:o.shop.name,provider:o.provider,status:o.status,sourceStatus:o.sourceStatus,createdAt:o.createdAt?.toISOString()??null,costMinor:o.costMinor,currency:o.currency})),incidents:incidents.map(i=>({id:i.id,orderId:i.orderId,label:i.order.label,provider:i.order.provider,shop:i.order.shop.name,code:i.code,kind:i.kind,severity:i.severity,state:i.state,evidence:i.evidence,ruleVersion:i.ruleVersion,detectedAt:i.detectedAt.toISOString(),costMinor:i.order.costMinor,currency:i.order.currency})),claims:claims.map(c=>({id:c.id,incidentId:c.incidentId,label:c.incident.order.label,status:c.status,message:c.message,approvedAt:c.approvedAt?.toISOString()??null,requestedMinor:c.requestedMinor,approvedMinor:c.approvedMinor,confirmedMinor:c.confirmedMinor,currency:c.currency,externalReference:c.externalReference,verificationSource:c.verificationSource})),sync:integration?{...integration,lastSyncAt:integration.lastSyncAt?.toISOString()??null}:null,plan:workspace.subscriptionStatus};
  });
}
