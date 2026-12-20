import {toNextJsHandler} from "better-auth/next-js";
import {auth} from "@/lib/auth";
import {boundedText} from "@/lib/body";
import {ApiError} from "@/lib/session";
export const dynamic="force-dynamic";
export const GET=(request:Request)=>toNextJsHandler(auth()).GET(request);
export async function POST(request:Request){
  try{
    const body=await boundedText(request,32768);
    return await toNextJsHandler(auth()).POST(new Request(request.url,{method:"POST",headers:request.headers,body}));
  }catch(e){if(e instanceof ApiError)return Response.json({error:e.message},{status:e.status,headers:{"Cache-Control":"no-store"}});return Response.json({error:"Authentication unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});}
}
