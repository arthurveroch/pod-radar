import {runJobs} from "@/services/jobs";
import {timingSafeEqual} from "node:crypto";
export const maxDuration=300;
export async function GET(r:Request){const key=process.env.CRON_SECRET;const given=r.headers.get("authorization")??"";if(!key||key.length<32||Buffer.byteLength(given)!==Buffer.byteLength(key)+7||!timingSafeEqual(Buffer.from(given),Buffer.from("Bearer "+key)))return new Response("Unauthorized",{status:401});return Response.json(await runJobs());}
