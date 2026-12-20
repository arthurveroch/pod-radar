import {IncidentDetail} from "@/components/incidents/IncidentDetail";
import {pageWorkspace} from "@/lib/session";
import {loadDashboard} from "@/models/dashboard";
import {tenantTx} from "@/lib/db";
import {notFound} from "next/navigation";
export default async function Page({params}:{params:Promise<{id:string}>}){const {workspace}=await pageWorkspace(),{id}=await params;const data=await loadDashboard(workspace.id),incident=data.incidents.find(i=>i.id===id);if(!incident)notFound();const events=await tenantTx(workspace.id,tx=>tx.observation.findMany({where:{orderId:incident.orderId,order:{workspaceId:workspace.id}},orderBy:{observedAt:"asc"}}));return <IncidentDetail aiEnabled={process.env.ENABLE_AI_DRAFTS==="true"&&!!process.env.OPENAI_API_KEY} incident={incident} order={data.orders.find(o=>o.id===incident.orderId)} claim={data.claims.find(c=>c.incidentId===id)} events={events.map(e=>({status:e.status,observedAt:e.observedAt.toISOString()}))}/>;}
