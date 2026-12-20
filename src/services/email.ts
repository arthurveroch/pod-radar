import {Resend} from "resend";
export async function sendEmail(to:string,subject:string,text:string,idempotencyKey?:string){
  if(!process.env.RESEND_API_KEY||!process.env.MAIL_FROM)throw new Error("Email is not configured");
  const {error}=await new Resend(process.env.RESEND_API_KEY).emails.send({from:process.env.MAIL_FROM,to,subject,text},idempotencyKey?{idempotencyKey}:undefined);
  if(error)throw new Error("Email delivery failed");
}
