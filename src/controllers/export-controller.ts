import {api} from "@/lib/http";
import {tenantTx} from "@/lib/db";
import {consumeLimit} from "@/lib/rate-limit";
export function exportWorkspace(request:Request){return api(request,async({workspace,user})=>{
 await consumeLimit("export",workspace.id,3,86400000);
 return tenantTx(workspace.id,async tx=>{
   const [shops,orders,incidents,claims,logs]=await Promise.all([
      tx.shop.findMany({where:{workspaceId:workspace.id},select:{id:true,externalId:true,name:true,selected:true,available:true,lastSyncAt:true}}),
      tx.order.findMany({where:{workspaceId:workspace.id},select:{id:true,shopId:true,externalId:true,label:true,provider:true,status:true,sourceStatus:true,createdAt:true,productionAt:true,shippedAt:true,observedAt:true,costMinor:true,currency:true,items:true}}),
      tx.incident.findMany({where:{workspaceId:workspace.id}}),
      tx.claim.findMany({where:{workspaceId:workspace.id}}),
      tx.auditLog.findMany({where:{workspaceId:workspace.id}}),
   ]);
   return {exportedAt:new Date(),account:{email:user.email,name:user.name},preferences:{timezone:workspace.timezone,alertEmail:workspace.alertEmail,dailyDigest:workspace.dailyDigest},shops,orders,incidents,claims,logs};
 });
});}
