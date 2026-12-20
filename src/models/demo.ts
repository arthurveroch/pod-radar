import type {DashboardData} from "./order";
const d=(days:number)=>new Date(Date.now()-days*86400000).toISOString();
const rows=[
  ["10482","SwiftPOD","production",1840,"production_delay","INC-002","critical","detected","Production has been open for 15 business days; critical threshold 13. Investigate before requesting compensation."],
  ["10491","Monster Digital","error",3250,"production_error","INC-003","critical","detected","Source reported a production error."],
  ["10503","District Photo","production",1280,"stalled","INC-004","warning","detected","Status has been unchanged for 6 observed business days."],
  ["10511","Sensaria","shipped",2490,"missing_tracking","INC-005","warning","detected","Tracking number is missing after the grace period."],
  ["10520","SwiftPOD","shipped",2640,"production_delay","INC-001","warning","resolved","Production delay resolved when shipment was observed."],
  ["10532","Monster Digital","shipped",2190,"production_delay","INC-001","warning","resolved","Production delay resolved."],
] as const;
export function getDemo():DashboardData{
 const orders:DashboardData["orders"]=rows.map(([label,provider,status,cost],index)=>({id:"order-"+index,label:"#"+label,provider,shop:index%2?"Studio North":"Coastal Prints",status,sourceStatus:status,createdAt:d(20-index*2),costMinor:cost,currency:"USD"}));
 for(let i=0;i<32;i++)orders.push({id:"healthy-"+i,label:"#"+(10600+i),provider:["SwiftPOD","Sensaria","District Photo"][i%3],shop:i%2?"Studio North":"Coastal Prints",status:i%3===0?"production":"shipped",sourceStatus:i%3===0?"in-production":"fulfilled",createdAt:d(i%10),costMinor:1800+i*10,currency:"USD"});
 return {shops:[{id:"coastal",name:"Coastal Prints",selected:true},{id:"studio",name:"Studio North",selected:true}],orders,incidents:rows.map(([label,provider,,cost,kind,code,severity,state,evidence],index)=>({id:"incident-"+index,orderId:"order-"+index,label:"#"+label,provider,shop:orders[index].shop,code,kind,severity,state,evidence,ruleVersion:"2026-12-v1",detectedAt:d(4+index),costMinor:cost,currency:"USD"})),claims:[{id:"demo-claim",incidentId:"incident-3",label:"#10511",status:"pending",message:"Hello Printify Support, could you please investigate the missing tracking number for order #10511?",approvedAt:d(1),requestedMinor:2490,approvedMinor:null,confirmedMinor:null,currency:"USD",externalReference:"DEMO-481",verificationSource:null},{id:"demo-claim-2",incidentId:"incident-4",label:"#10520",status:"resolved",message:"Example investigation",approvedAt:d(4),requestedMinor:2640,approvedMinor:2640,confirmedMinor:1800,currency:"USD",externalReference:"DEMO-479",verificationSource:"Illustrative credit receipt"}],sync:{status:"connected",lastSyncAt:d(0),lastError:null},plan:"free"};
}
