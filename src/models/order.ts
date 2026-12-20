export type NormalizedOrder = {
  externalId: string; label: string; provider: string|null; status: string; sourceStatus: string;
  createdAt: Date|null; productionAt: Date|null; shippedAt: Date|null; statusSince: Date|null;
  observedAt: Date; costMinor: number|null; currency: string|null; tracking: string|null; carrier: string|null;
  items: { productId:string|null; quantity:number|null; providerId:string|null; title:string|null; costMinor:number|null; shippingMinor:number|null }[];
};
export type Finding = {kind:string; code:string; severity:"warning"|"critical"; evidence:string; ruleVersion:string};
export type DashboardData = {
  shops: {id:string; name:string; selected:boolean; available?:boolean}[];
  orders: {id:string; label:string; shop:string; provider:string|null; status:string; sourceStatus:string; createdAt:string|null; costMinor:number|null; currency:string|null}[];
  incidents: {id:string; orderId:string; label:string; provider:string|null; shop:string; code:string; kind:string; severity:string; state:string; evidence:string; ruleVersion:string; detectedAt:string; costMinor:number|null; currency:string|null}[];
  claims: {id:string; incidentId:string; label:string; status:string; message:string; approvedAt:string|null; requestedMinor:number|null; approvedMinor:number|null; confirmedMinor:number|null; currency:string|null; externalReference:string|null; verificationSource:string|null}[];
  sync: {status:string; lastSyncAt:string|null; lastError:string|null}|null;
  plan:string;
};
