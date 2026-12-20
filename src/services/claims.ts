import {tenantTx,lockWorkspace} from "@/lib/db";
import {ApiError} from "@/lib/session";
import {approvalValid,draftInvestigation,payloadHash} from "./claim-draft";
import {z} from "zod";
export const claimActionSchema=z.discriminatedUnion("action",[
  z.object({action:z.literal("prepare"),incidentId:z.string().min(1)}),
  z.object({action:z.literal("edit"),id:z.string(),message:z.string().trim().min(10).max(4000)}),
  z.object({action:z.literal("approve"),id:z.string(),message:z.string().min(10).max(4000),consent:z.literal(true)}),
  z.object({action:z.literal("sent"),id:z.string(),reference:z.string().trim().max(200).optional()}),
  z.object({action:z.literal("update"),id:z.string(),status:z.enum(["pending","action_required","rejected","resolved"])}),
  z.object({action:z.literal("financial"),id:z.string(),requestedMinor:z.number().int().min(0).max(100000000).nullable(),approvedMinor:z.number().int().min(0).max(100000000).nullable(),confirmedMinor:z.number().int().min(0).max(100000000).nullable(),currency:z.enum(["USD","EUR","GBP","CAD","AUD"]),source:z.string().trim().min(5).max(500)})
]);
export async function claimAction(workspaceId:string,actor:string,input:z.infer<typeof claimActionSchema>){
  return tenantTx(workspaceId,async tx=>{
    await lockWorkspace(tx,workspaceId);
    if(input.action==="prepare"){
      const incident=await tx.incident.findFirst({where:{id:input.incidentId,workspaceId},include:{order:true}});
      if(!incident)throw new ApiError(404,"Incident not found.");
      const c=await tx.claim.upsert({where:{orderId:incident.orderId},create:{workspaceId,incidentId:incident.id,orderId:incident.orderId,message:draftInvestigation(incident.order.label,incident.evidence)},update:{}});
      await tx.auditLog.create({data:{workspaceId,actor,action:"claim.prepare",entityId:c.id}});
      return {id:c.id};
    }
    const c=await tx.claim.findFirst({where:{id:input.id,workspaceId}});
    if(!c)throw new ApiError(404,"Claim not found.");
    let data:Record<string,unknown>={};
    if(input.action==="edit"){if(!["draft","approved"].includes(c.status))throw new ApiError(409,"Sent investigation cannot be edited.");data={message:input.message,status:"draft",payloadHash:null,approvedAt:null,approvedBy:null};}
    if(input.action==="approve"){if(!["draft","approved"].includes(c.status)||input.message!==c.message)throw new ApiError(409,"Save the current draft before approving.");data={status:"approved",payloadHash:payloadHash(c.message),approvedAt:new Date(),approvedBy:actor};}
    if(input.action==="sent"){if(c.status!=="approved"||!approvalValid(c.message,c.payloadHash,c.approvedAt))throw new ApiError(409,"Approve the exact draft first (approval expires after 24 hours).");data={status:"sent",sentAt:new Date(),externalReference:input.reference||null};}
    if(input.action==="update"){if(!["sent","pending","action_required"].includes(c.status))throw new ApiError(409,"Only a sent investigation can be updated.");data={status:input.status};}
    if(input.action==="financial"){
      if(!["sent","pending","action_required","resolved"].includes(c.status))throw new ApiError(409,"Record amounts only for a sent investigation.");
      if(input.confirmedMinor!==null&&(input.approvedMinor===null||input.confirmedMinor>input.approvedMinor))throw new ApiError(422,"Confirmed amount must not exceed the approved amount.");
      if(input.approvedMinor!==null&&(input.requestedMinor===null||input.approvedMinor>input.requestedMinor))throw new ApiError(422,"Approved amount must not exceed requested amount.");
      data={requestedMinor:input.requestedMinor,approvedMinor:input.approvedMinor,confirmedMinor:input.confirmedMinor,currency:input.currency,verificationSource:input.source,confirmedAt:input.confirmedMinor!==null?new Date():null};
    }
    const result=await tx.claim.updateMany({where:{workspaceId,id:c.id,updatedAt:c.updatedAt},data});
    if(!result.count)throw new ApiError(409,"Claim changed. Refresh and retry.");
    await tx.auditLog.create({data:{workspaceId,actor,action:"claim."+input.action,entityId:c.id,details:input.action==="financial"?JSON.stringify({before:{requested:c.requestedMinor,approved:c.approvedMinor,confirmed:c.confirmedMinor,currency:c.currency},after:data}):null}});
    return {id:c.id};
  });
}
export async function changeIncident(workspaceId:string,actor:string,id:string,action:"dismiss"|"reopen",reason:string){
  await tenantTx(workspaceId,async tx=>{
    await lockWorkspace(tx,workspaceId);
    const i=await tx.incident.findFirst({where:{id,workspaceId}});if(!i)throw new ApiError(404,"Incident not found.");
    await tx.incident.update({where:{id:i.id},data:{state:action==="dismiss"?"dismissed":"detected"}});
    await tx.auditLog.create({data:{workspaceId,actor,action:"incident."+action,entityId:id,details:reason}});
  });return {ok:true};
}
