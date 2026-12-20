import {z} from "zod";
import {sendEmail} from "@/services/email";
export async function POST(r:Request){
  try{const origin=r.headers.get("origin");if(!process.env.APP_URL||origin!==new URL(process.env.APP_URL).origin)return Response.json({error:"Invalid origin."},{status:403});
    const v=z.object({email:z.email().max(254),message:z.string().trim().min(10).max(2000),website:z.string().max(0).optional()}).parse(await r.json());
    if(!process.env.CONTACT_EMAIL)return Response.json({error:"Contact is not configured for this environment."},{status:503});
    await sendEmail(process.env.CONTACT_EMAIL,"POD Radar inquiry",v.email+"\n\n"+v.message);
    return Response.json({ok:true});
  }catch(e){return Response.json({error:"Unable to send message. Check the fields and try again."},{status: e instanceof z.ZodError?422:503});}
}
