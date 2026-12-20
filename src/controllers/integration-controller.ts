import {boundedJson} from "@/lib/body";
import {api} from "@/lib/http";
import {ApiError} from "@/lib/session";
import {connectPrintify,selectShops,disconnect,syncWorkspace} from "@/services/integration";
import {z} from "zod";
export const integrationAction=(r:Request,action:string)=>api(r,async({workspace})=>{
  switch(action){
    case "connect": {const input=z.object({token:z.string().trim().min(10).max(2000),consent:z.literal(true)}).parse(await boundedJson(r));return connectPrintify(workspace.id,input.token,input.consent);}
    case "select": return selectShops(workspace.id,z.object({ids:z.array(z.string()).max(3)}).parse(await boundedJson(r)).ids);
    case "disconnect": return disconnect(workspace.id);
    case "sync": return syncWorkspace(workspace.id,true);
    default:throw new ApiError(404,"Unknown action.");
  }
});
