import {api} from "@/lib/http";
import {suggestDraft} from "@/services/ai";
import {z} from "zod";
export const POST=(r:Request)=>api(r,async({workspace})=>suggestDraft(workspace.id,z.object({incidentId:z.string()}).parse(await r.json()).incidentId));
