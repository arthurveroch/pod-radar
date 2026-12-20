import {afterAll,beforeAll,describe,expect,it,vi} from "vitest";
import {db} from "@/lib/db";
import {auth} from "@/lib/auth";
import {requireWorkspace} from "@/lib/session";
const messages:string[]=[];
vi.mock("@/services/email",()=>({sendEmail:async(_to:string,_subject:string,text:string)=>{messages.push(text);}}));
const url=process.env.TEST_DATABASE_URL;
const email="auth-test-"+crypto.randomUUID()+"@example.invalid";
const base="http://127.0.0.1:3000";
const password="Long-local-test-password-2026!";
async function call(path:string,body?:Record<string,unknown>,cookie?:string){
 return auth().handler(new Request(base+"/api/auth"+path,{method:body?"POST":"GET",headers:{origin:base,"content-type":"application/json","x-forwarded-for":"192.0.2.10",...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})}));
}
describe.runIf(!!url)("Better Auth against disposable PostgreSQL (email transport mocked)",()=>{
 beforeAll(()=>{if(!url||!new URL(url).pathname.endsWith("_test"))throw Error("Disposable test database required");vi.stubEnv("DATABASE_URL",url);vi.stubEnv("BETTER_AUTH_URL",base);vi.stubEnv("BETTER_AUTH_SECRET","local-test-auth-secret-abcdefghijklmnopqrstuvwxyz");});
 afterAll(async()=>{if(url)await db().user.deleteMany({where:{email}});vi.unstubAllEnvs();});
 it("requires verified email, signs in, resolves workspace and revokes sessions after reset",async()=>{
   const signup=await call("/sign-up/email",{email,password,name:"Test Merchant",callbackURL:"/app"});
   expect(signup.status).toBe(200);
   expect(messages.length).toBe(1);
   const before=await call("/sign-in/email",{email,password});
   expect(before.status).not.toBe(200);
   const verify=new URL(messages[0]);
   const verifyResponse=await auth().handler(new Request(verify));
   expect([200,302,303]).toContain(verifyResponse.status);
   const login=await call("/sign-in/email",{email,password});
   expect(login.status).toBe(200);
   const cookie=login.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");
   expect(cookie).toBeTruthy();
   const ctx=await requireWorkspace(new Headers({cookie}));
   expect(ctx.user.email).toBe(email);
   expect(ctx.workspace.ownerId).toBe(ctx.user.id);
   const resetRequest=await call("/request-password-reset",{email,redirectTo:base+"/reset-password"});
   expect(resetRequest.status).toBe(200);
   expect(messages.length).toBe(2);
   const link=new URL(messages[1]);
   const resetPage=await auth().handler(new Request(link));
   const redirect=resetPage.headers.get("location");
   expect(redirect).toBeTruthy();
   const token=new URL(redirect!,base).searchParams.get("token");
   expect(token).toBeTruthy();
   const reset=await call("/reset-password",{token,newPassword:"New-local-only-password-1234!"});
   expect(reset.status).toBe(200);
   await expect(requireWorkspace(new Headers({cookie}))).rejects.toMatchObject({status:401});
   const old=await call("/sign-in/email",{email,password});
   expect(old.status).not.toBe(200);
 });
});
