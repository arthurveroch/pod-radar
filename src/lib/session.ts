import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {auth} from "./auth";
import {db} from "./db";
export class ApiError extends Error{constructor(public status:number,message:string){super(message);}}
export async function requireWorkspace(h:Headers){
  const session=await auth().api.getSession({headers:h});
  if(!session?.user?.emailVerified)throw new ApiError(401,"Sign in with a verified email.");
  const workspace=await db().workspace.upsert({where:{ownerId:session.user.id},create:{ownerId:session.user.id},update:{}});
  return {workspace,user:session.user};
}
export async function pageWorkspace(){try{return await requireWorkspace(await headers());}catch(e){if(e instanceof ApiError&&e.status===401)redirect("/login");throw e;}}
