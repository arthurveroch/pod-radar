import {api} from "@/lib/http";
import {ApiError} from "@/lib/session";
import {checkout,portal} from "@/services/billing";
export const POST=async(r:Request,{params}:{params:Promise<{action:string}>})=>api(r,async({workspace,user})=>{const {action}=await params;if(action==="checkout")return checkout(workspace.id,user.email);if(action==="portal")return portal(workspace.id);throw new ApiError(404,"Unknown action.");});
