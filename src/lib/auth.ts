import {betterAuth} from "better-auth";
import {prismaAdapter} from "better-auth/adapters/prisma";
import {db} from "./db";
import {sendEmail} from "@/services/email";
function makeAuth(){
  if(!process.env.BETTER_AUTH_SECRET || !process.env.BETTER_AUTH_URL)throw new Error("Auth is not configured");
  return betterAuth({
    secret:process.env.BETTER_AUTH_SECRET, baseURL:process.env.BETTER_AUTH_URL,
    database:prismaAdapter(db(),{provider:"postgresql"}),
    emailAndPassword:{enabled:true,requireEmailVerification:true,minPasswordLength:12,sendResetPassword:async({user,url})=>sendEmail(user.email,"Reset your POD Radar password",url)},
    emailVerification:{sendOnSignUp:true,autoSignInAfterVerification:true,sendVerificationEmail:async({user,url})=>sendEmail(user.email,"Verify your POD Radar email",url)},
    databaseHooks:{user:{create:{after:async user=>{await db().workspace.upsert({where:{ownerId:user.id},create:{ownerId:user.id},update:{}});}}}},
    rateLimit:{enabled:true}
  });
}
let instance:ReturnType<typeof makeAuth>|undefined;
export function auth(){return instance??=makeAuth();}
