import {boundedJson} from "@/lib/body";
import {api} from "@/lib/http";
import {claimAction,claimActionSchema} from "@/services/claims";
export const mutateClaim=(request:Request)=>api(request,async({workspace,user})=>claimAction(workspace.id,user.id,claimActionSchema.parse(await boundedJson(request))));
