import {IncidentDetail} from "@/components/incidents/IncidentDetail";
import {getDemo} from "@/models/demo";
import {notFound} from "next/navigation";
export default async function Page({params}:{params:Promise<{id:string}>}){const data=getDemo(),{id}=await params;const incident=data.incidents.find(i=>i.id===id);if(!incident)notFound();return <IncidentDetail demo incident={incident} order={data.orders.find(o=>o.id===incident.orderId)} claim={data.claims.find(c=>c.incidentId===id)}/>;}
