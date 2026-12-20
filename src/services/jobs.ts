import {db} from "@/lib/db";
import {syncWorkspace} from "./integration";
import {sendEmail} from "./email";
export async function runJobs(){
  const p=db(),now=new Date();
  const due=process.env.PRINTIFY_BETA_ENABLED==="true"?await p.integration.findMany({where:{status:{not:"reauthorize"},NOT:{AND:[{status:{in:["audit_complete","quota_reached"]}},{workspace:{subscriptionStatus:{notIn:["active","trialing"]}}}]},AND:[{OR:[{nextSyncAt:null},{nextSyncAt:{lte:now}}]},{OR:[{leaseUntil:null},{leaseUntil:{lt:now}}]}],workspace:{shops:{some:{selected:true,available:true}}}},select:{workspaceId:true},orderBy:[{nextSyncAt:{sort:"asc",nulls:"first"}},{id:"asc"}],take:3}):[];
  await p.rateBucket.deleteMany({where:{expiresAt:{lt:new Date(+now-86400000)}}});
  await p.rateLimit.deleteMany({where:{lastRequest:{lt:BigInt(+now-7*86400000)}}});
  await Promise.allSettled(due.map(i=>syncWorkspace(i.workspaceId)));
  const reminders=await p.claim.findMany({where:{status:{in:["sent","pending"]},sentAt:{lt:new Date(now.getTime()-7*86400000)}},select:{id:true,workspaceId:true}});
  for(const c of reminders){await p.notification.upsert({where:{workspaceId_eventKey:{workspaceId:c.workspaceId,eventKey:"claim-reminder:"+c.id}},create:{workspaceId:c.workspaceId,eventKey:"claim-reminder:"+c.id,subject:"Review an outstanding investigation",body:"An investigation has been open for at least 7 days. Review it in your POD Radar workspace."},update:{}});}
  // Once per local calendar day after 08:00, with a durable deduplication key.
  const digestWorkspaces=await p.workspace.findMany({where:{dailyDigest:true,integration:{isNot:null}},select:{id:true,timezone:true}});
  for(const w of digestWorkspaces){
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:w.timezone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(now);
    const part=(type:string)=>parts.find(p=>p.type===type)?.value??"";
    if(Number(part("hour"))<8)continue;
    const day=part("year")+"-"+part("month")+"-"+part("day");
    const count=await p.incident.count({where:{workspaceId:w.id,state:"detected"}});
    if(!count)continue;
    await p.notification.upsert({where:{workspaceId_eventKey:{workspaceId:w.id,eventKey:"digest:"+day}},create:{workspaceId:w.id,eventKey:"digest:"+day,subject:"Your daily POD Radar summary",body:count+" open incidents. Review the current evidence and actions in "+(process.env.APP_URL??"http://localhost:3000")+"/app/incidents"},update:{}});
  }
  const pending=await p.notification.findMany({where:{status:"pending",nextAttemptAt:{lte:now},attempts:{lt:4}},include:{workspace:{include:{owner:true}}},orderBy:{nextAttemptAt:"asc"},take:25});
  for(const n of pending){
    if(n.eventKey.startsWith("digest:")?!n.workspace.dailyDigest:!n.workspace.alertEmail){await p.notification.update({where:{id:n.id},data:{status:"disabled"}});continue;}
    const acquired=await p.notification.updateMany({where:{id:n.id,status:"pending",nextAttemptAt:{lte:now}},data:{attempts:{increment:1},nextAttemptAt:new Date(now.getTime()+600000)}});
    if(!acquired.count)continue;
    try{await sendEmail(n.workspace.owner.email,n.subject,n.body,n.id);await p.notification.update({where:{id:n.id},data:{status:"sent",sentAt:new Date()}});}
    catch{await p.notification.update({where:{id:n.id},data:{status:n.attempts>=3?"failed":"pending",nextAttemptAt:new Date(now.getTime()+60000*2**n.attempts)}});}
  }
  return {workspaces:due.length,notifications:pending.length};
}
