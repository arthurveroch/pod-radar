import {boundedJson} from "@/lib/body";
import {api} from "@/lib/http";
import {tenantTx} from "@/lib/db";
import {z} from "zod";
export const GET=(r:Request)=>api(r,async({workspace})=>({alertEmail:workspace.alertEmail,dailyDigest:workspace.dailyDigest,timezone:workspace.timezone}));
export const POST=(r:Request)=>api(r,async({workspace})=>{const input=z.object({alertEmail:z.boolean(),dailyDigest:z.boolean(),timezone:z.string().refine(v=>{try{new Intl.DateTimeFormat("en",{timeZone:v});return true;}catch{return false;}})}).parse(await boundedJson(r));await tenantTx(workspace.id,tx=>tx.workspace.update({where:{id:workspace.id},data:input}));return {ok:true};});
