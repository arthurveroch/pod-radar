import {retryAfterMs} from "./retry";
import {z} from "zod";
import type {NormalizedOrder} from "@/models/order";
const statusMap:Record<string,string>={"pending":"pending","on-hold":"pending","sending-to-production":"pending","in-production":"production","fulfilled":"shipped","canceled":"cancelled","cancelled":"cancelled","has-issues":"error","payment-not-received":"pending","production-error":"error"};
const integer=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=2147483647?v:null;
const str=(v:unknown)=>typeof v==="string"&&v.trim()?v:null;
const date=(v:unknown)=>{const s=str(v);if(!s)return null;const t=new Date(s);return Number.isNaN(t.getTime())?null:t;};
const rawSchema=z.object({id:z.string(),status:z.string(),created_at:z.unknown().optional(),sent_to_production_at:z.unknown().optional(),fulfilled_at:z.unknown().optional(),metadata:z.record(z.string(),z.unknown()).optional(),line_items:z.array(z.record(z.string(),z.unknown())).optional(),shipments:z.array(z.record(z.string(),z.unknown())).optional(),total_shipping:z.unknown().optional()});
export function normalizeOrder(raw:unknown,now:Date,currency:string|null):NormalizedOrder {
  const o=rawSchema.parse(raw);
  const items=(o.line_items??[]).map(i=>({productId:str(i.product_id),quantity:integer(i.quantity),providerId:typeof i.print_provider_id==="number"?String(i.print_provider_id):str(i.print_provider_id),title:i.metadata&&typeof i.metadata==="object"?str((i.metadata as Record<string,unknown>).title):null,costMinor:integer(i.cost),shippingMinor:integer(i.shipping_cost)}));
  const providers=[...new Set(items.map(i=>i.providerId).filter(Boolean))];
  const totalKnown=items.length>0&&items.every(i=>i.costMinor!==null)&&integer(o.total_shipping)!==null;
  // Source cost semantics require validation on a real account: do not infer unknown currency.
  const total=totalKnown?items.reduce((sum,i)=>sum+i.costMinor!,0)+integer(o.total_shipping)!:null;
  const costMinor=currency?integer(total):null;
  const shipment=o.shipments?.find(s=>str(s.number));
  return {externalId:o.id,label:str(o.metadata?.shop_order_label)??o.id,provider:providers.length===1?"Provider #"+providers[0]:providers.length>1?"Multiple providers":null,status:Object.hasOwn(statusMap,o.status)?statusMap[o.status]:"unknown",sourceStatus:o.status,createdAt:date(o.created_at),productionAt:date(o.sent_to_production_at),shippedAt:date(o.fulfilled_at),statusSince:null,observedAt:now,costMinor,currency:costMinor===null?null:currency,tracking:str(shipment?.number),carrier:str(shipment?.carrier),items};
}
export class ProviderError extends Error{constructor(public status:number,public retryAfter:number|null=null){super(status===401||status===403?"Reconnect Printify.":status===429?"Printify rate limit reached.":"Printify is temporarily unavailable.");}}
export class PrintifyAdapter {
  constructor(private token:string){}
  capabilities(){return {readOrders:true,manualInvestigation:true,submitClaim:false,webhooks:false};}
  private async get(path:string){
    let res:Response;try{res=await fetch("https://api.printify.com/v1"+path,{headers:{Authorization:"Bearer "+this.token,Accept:"application/json"},signal:AbortSignal.timeout(15000),cache:"no-store",redirect:"error"});}catch{throw new ProviderError(503);}
    if(!res.ok)throw new ProviderError(res.status,retryAfterMs(res.headers.get("retry-after")));
    try{return await res.json();}catch{throw new ProviderError(502);}
  }
  async listShops(){const raw=await this.get("/shops.json");return z.array(z.object({id:z.union([z.number(),z.string()]),title:z.string()})).parse(raw).map(s=>({externalId:String(s.id),name:s.title}));}
  async listOrders(shopId:string,page:number){return z.object({data:z.array(z.unknown()),current_page:z.number().int().positive(),last_page:z.number().int().nonnegative()}).parse(await this.get("/shops/"+encodeURIComponent(shopId)+"/orders.json?limit=10&page="+page));}
}
