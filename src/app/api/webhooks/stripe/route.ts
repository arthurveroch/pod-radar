import {boundedText} from "@/lib/body";
import {stripeWebhook} from "@/services/billing";
import {ApiError} from "@/lib/session";
export async function POST(r:Request){try{await stripeWebhook(await boundedText(r,256_000),r.headers.get("stripe-signature")??"");return Response.json({received:true});}catch(e){return Response.json({error:"Webhook rejected."},{status:e instanceof ApiError?e.status:500});}}
