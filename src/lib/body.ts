import {ApiError} from "./session";
export async function boundedText(request:Request,maxBytes=16_384){
  const length=request.headers.get("content-length");
  if(length&&Number(length)>maxBytes)throw new ApiError(413,"Request too large.");
  const reader=request.body?.getReader();
  if(!reader)return "";
  const parts:Uint8Array[]=[];let total=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>maxBytes){await reader.cancel();throw new ApiError(413,"Request too large.");}parts.push(value);}}finally{reader.releaseLock();}
  return new TextDecoder().decode(Buffer.concat(parts));
}
export async function boundedJson(request:Request){if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new ApiError(415,"JSON required.");return JSON.parse(await boundedText(request));}
