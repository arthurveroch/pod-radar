import OpenAI from "openai";
import {ApiError} from "@/lib/session";
import {db} from "@/lib/db";
export async function suggestDraft(workspaceId:string,incidentId:string){
  if(process.env.ENABLE_AI_DRAFTS!=="true"||!process.env.OPENAI_API_KEY)throw new ApiError(403,"AI draft suggestions are not enabled.");
  const incident=await db().incident.findFirst({where:{workspaceId,id:incidentId},select:{code:true,kind:true,severity:true,ruleVersion:true}});
  if(!incident)throw new ApiError(404,"Incident not found.");
  const since=new Date(Date.now()-86400000);
  const recent=await db().auditLog.count({where:{workspaceId,action:"ai.draft",createdAt:{gte:since}}});
  if(recent>=10)throw new ApiError(429,"Daily AI suggestion limit reached.");
  await db().auditLog.create({data:{workspaceId,actor:"merchant",action:"ai.draft",entityId:incidentId}});
  // Never send merchant, buyer, order ID, or arbitrary supplier payload to the model.
  const result=await new OpenAI({apiKey:process.env.OPENAI_API_KEY,timeout:10000,maxRetries:0}).responses.create({
    model:process.env.OPENAI_MODEL||"gpt-6-luna",input:[{role:"developer",content:"Write a short polite English request to official Printify support to investigate an order. Use the incident type only, do not claim a delay duration, loss, eligibility, or compensation. Do not invent facts; ask for current status. No order ID or personal data."},{role:"user",content:JSON.stringify(incident)}],max_output_tokens:250,store:false
  });
  return {suggestion:result.output_text};
}
