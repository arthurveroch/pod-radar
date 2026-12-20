import {createHmac} from "node:crypto";
import {db} from "./db";
import {ApiError} from "./session";
// The key is hashed server-side; never persist raw email, IP or tokens here.
export async function consumeLimit(scope:string,subject:string,max:number,windowMs:number,now=new Date()){
  const secret=process.env.BETTER_AUTH_SECRET;
  if(!secret||secret.length<32)throw new ApiError(503,"Rate limiter not configured.");
  const key=createHmac("sha256",secret).update(scope+"\0"+subject).digest("hex");
  const until=new Date(now.getTime()+windowMs);
  // PostgreSQL serializes conflicting upserts; a denied request never increments.
  const result=await db().$queryRaw<{count:number}[]>`
    INSERT INTO "RateBucket" ("key","count","expiresAt") VALUES (${key},1,${until})
    ON CONFLICT ("key") DO UPDATE SET
      "count"=CASE WHEN "RateBucket"."expiresAt" <= ${now} THEN 1 ELSE "RateBucket"."count"+1 END,
      "expiresAt"=CASE WHEN "RateBucket"."expiresAt" <= ${now} THEN ${until} ELSE "RateBucket"."expiresAt" END
    WHERE "RateBucket"."expiresAt" <= ${now} OR "RateBucket"."count" < ${max}
    RETURNING "count"`;
  if(!result.length)throw new ApiError(429,"Rate limit reached. Try again later.");
}
