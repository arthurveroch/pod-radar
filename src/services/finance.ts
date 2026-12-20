import type {DashboardData} from "../models/order";
export const activeIncident=(state:string)=>!["resolved","dismissed"].includes(state);
export function metrics(data: DashboardData) {
  const open=data.incidents.filter(i=>activeIncident(i.state));
  const grouped:Record<string,{risk:number;requested:number;approved:number;confirmed:number}>={};
  const get=(c:string)=>(grouped[c]??={risk:0,requested:0,approved:0,confirmed:0});
  const seen=new Set<string>();
  for(const i of open){if(!seen.has(i.orderId)){seen.add(i.orderId);if(i.currency && i.costMinor!==null)get(i.currency).risk+=i.costMinor;}}
  for(const c of data.claims){if(!c.currency)continue;const g=get(c.currency); if(["sent","pending","action_required"].includes(c.status))g.requested+=c.requestedMinor??0;g.approved+=c.approvedMinor??0;g.confirmed+=c.confirmedMinor??0;}
  return {orders:data.orders.length,open:open.length,critical:open.filter(i=>i.severity==="critical").length,grouped,unknownRisk:open.filter(i=>!i.currency||i.costMinor===null).map(i=>i.orderId).filter((id,i,a)=>a.indexOf(id)===i).length};
}
export function money(minor:number|null,currency:string|null){if(minor===null||!currency)return "Unknown";try{return new Intl.NumberFormat("en-US",{style:"currency",currency}).format(minor/100);}catch{return `${currency} ${(minor/100).toFixed(2)}`;}}
export function totals(grouped:ReturnType<typeof metrics>["grouped"], key:"risk"|"requested"|"approved"|"confirmed"){const values=Object.entries(grouped);return values.length?values.map(([c,v])=>money(v[key],c)).join(" · "):"—";}
