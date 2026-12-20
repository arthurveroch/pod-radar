import {ZodError} from "zod";
import {ApiError,requireWorkspace} from "./session";
export async function api(request:Request,handler:(ctx:Awaited<ReturnType<typeof requireWorkspace>>)=>Promise<unknown>){
  try{
    if(!["GET","HEAD"].includes(request.method)){
      const origin=request.headers.get("origin");const expected=process.env.BETTER_AUTH_URL;
      if(!origin||!expected||origin!==new URL(expected).origin)throw new ApiError(403,"Cross-origin request rejected.");
    }
    const ctx=await requireWorkspace(request.headers);
    return Response.json(await handler(ctx),{headers:{"Cache-Control":"no-store"}});
  }catch(e){const correlationId=crypto.randomUUID();if(e instanceof ApiError)return Response.json({error:e.message,correlationId},{status:e.status,headers:{"Cache-Control":"no-store",...(e.status===429?{"Retry-After":"60"}:{})}});if(e instanceof ZodError||e instanceof SyntaxError)return Response.json({error:"Invalid input.",correlationId},{status:422});console.error("Request failed",correlationId);return Response.json({error:"Service unavailable.",correlationId},{status:500});}
}
