import {boundedJson} from "@/lib/body";
import {api} from "@/lib/http";
import {tenantTx} from "@/lib/db";
import {ApiError} from "@/lib/session";
import {changeIncident} from "@/services/claims";
import {z} from "zod";
export const GET=(r:Request,{params}:{params:Promise<{id:string}>})=>api(r,async({workspace})=>{const {id}=await params;const i=await tenantTx(workspace.id,tx=>tx.incident.findFirst({where:{id,workspaceId:workspace.id},include:{order:{include:{observations:true}},claim:true}}));if(!i)throw new ApiError(404,"Incident not found.");return i;});
export const POST=(r:Request,{params}:{params:Promise<{id:string}>})=>api(r,async({workspace,user})=>{const {id}=await params;const input=z.object({action:z.enum(["dismiss","reopen"]),reason:z.string().trim().min(3).max(500)}).parse(await boundedJson(r));return changeIncident(workspace.id,user.id,id,input.action,input.reason);});
