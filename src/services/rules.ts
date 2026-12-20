import type { Finding, NormalizedOrder } from "../models/order";
export const RULE_VERSION = "2026-12-v1";
export const DEFAULT_THRESHOLDS = { productionBusinessDays: 7, warningGrace: 2, criticalGrace: 4, stuckBusinessDays: 5, trackingGraceDays: 2 };
export function businessDays(from: Date, to: Date) {
  const d = new Date(Date.UTC(from.getUTCFullYear(),from.getUTCMonth(),from.getUTCDate()));
  const end = Date.UTC(to.getUTCFullYear(),to.getUTCMonth(),to.getUTCDate());
  let count=0;
  while(d.getTime()<end){d.setUTCDate(d.getUTCDate()+1); if(d.getUTCDay()!==0 && d.getUTCDay()!==6) count++;}
  return count;
}
export function evaluate(order: NormalizedOrder, now: Date, t=DEFAULT_THRESHOLDS): Finding[] {
  const out: Finding[]=[];
  const add=(kind:string,code:string,severity:Finding["severity"],evidence:string)=>out.push({kind,code,severity,evidence,ruleVersion:RULE_VERSION});
  if(order.status==="production" && order.productionAt){
    const age=businessDays(order.productionAt,now), limit=t.productionBusinessDays+t.warningGrace, critical=limit+t.criticalGrace;
    if(age>limit) add("production_delay",age>critical?"INC-002":"INC-001",age>critical?"critical":"warning",`${age} business days since production began; review threshold ${limit}, critical threshold ${critical}. Weekdays UTC only; this is a monitoring threshold, not a compensation guarantee.`);
  }
  if(order.status==="error") add("production_error","INC-003","critical","Provider reported a production error. Verify current status with official support.");
  if(["pending","production"].includes(order.status) && order.statusSince){
    const age=businessDays(order.statusSince,now);
    if(age>t.stuckBusinessDays && !out.some(f=>f.kind==="production_delay")) add("stalled","INC-004","warning",`Status unchanged for ${age} observed business days; threshold ${t.stuckBusinessDays}.`);
  }
  if(order.status==="shipped" && order.shippedAt && !order.tracking && businessDays(order.shippedAt,now)>t.trackingGraceDays)
    add("missing_tracking","INC-005","warning","Shipment is marked fulfilled but no tracking number was provided after the configured grace period. Investigate; not proof of loss.");
  return out;
}
