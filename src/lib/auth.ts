import {betterAuth} from "better-auth";
import {prismaAdapter} from "better-auth/adapters/prisma";
import {db} from "./db";
import {sendEmail} from "@/services/email";
function makeAuth(){
  if(!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length<32 || !process.env.BETTER_AUTH_URL)throw new Error("Auth is not configured");
  return betterAuth({
    secret:process.env.BETTER_AUTH_SECRET, baseURL:process.env.BETTER_AUTH_URL,
    database:prismaAdapter(db(),{provider:"postgresql"}),
    emailAndPassword:{enabled:true,requireEmailVerification:true,minPasswordLength:12,maxPasswordLength:128,revokeSessionsOnPasswordReset:true,sendResetPassword:async({user,url})=>sendEmail(user.email,"Reset your POD Radar password",url)},
    emailVerification:{sendOnSignUp:true,autoSignInAfterVerification:true,sendVerificationEmail:async({user,url})=>sendEmail(user.email,"Verify your POD Radar email",url)},
    databaseHooks:{user:{create:{after:async user=>{await db().workspace.upsert({where:{ownerId:user.id},create:{ownerId:user.id},update:{}});}}}},
    rateLimit:{enabled:true,storage:"database",customRules:{"/sign-in/email":{window:60,max:5},"/sign-up/email":{window:300,max:5},"/request-password-reset":{window:300,max:3},"/send-verification-email":{window:300,max:3}}}
  });
}
let instance:ReturnType<typeof makeAuth>|undefined;
export function auth(){return instance??=makeAuth();}
