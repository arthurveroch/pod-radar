export function retryAfterMs(value:string|null,now=Date.now()){
  if(!value)return null;
  const seconds=/^\d+$/.test(value)?Number(value)*1000:Date.parse(value)-now;
  return Number.isFinite(seconds)?Math.max(1000,Math.min(seconds,86400000)):null;
}
export function syncDelayMs(failures:number,status:number,retryAfter:number|null){
  if(status===401||status===403)return 24*3600000;
  return Math.max(retryAfter??0,Math.min(3600000,60000*2**Math.min(failures,6)));
}
