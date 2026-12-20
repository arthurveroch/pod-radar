import {boundedJson} from "@/lib/body";
import {consumeLimit} from "@/lib/rate-limit";
import {ApiError} from "@/lib/session";
import {z} from "zod";
import {sendEmail} from "@/services/email";
export async function POST(r:Request){
  try{const origin=r.headers.get("origin");if(!process.env.APP_URL||origin!==new URL(process.env.APP_URL).origin)return Response.json({error:"Invalid origin."},{status:403});
    const v=z.object({email:z.email().max(254),message:z.string().trim().min(10).max(2000),website:z.string().max(0).optional()}).parse(await boundedJson(r));
    if(!process.env.CONTACT_EMAIL)return Response.json({error:"Contact is not configured for this environment."},{status:503});
    await consumeLimit("contact-global","all",30,3600000);
    await consumeLimit("contact-email",v.email.toLowerCase(),3,3600000);
    await sendEmail(process.env.CONTACT_EMAIL,"POD Radar inquiry",v.email+"\n\n"+v.message);
    return Response.json({ok:true});
  }catch(e){return Response.json({error:"Unable to send message. Check the fields and try again."},{status: e instanceof ApiError?e.status:e instanceof z.ZodError||e instanceof SyntaxError?422:503});}
}
