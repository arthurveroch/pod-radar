import { Claims } from "@/components/claims/Claims";
import {pageWorkspace} from "@/lib/session";
import {loadDashboard} from "@/models/dashboard";
export default async function Page({searchParams}:{searchParams:Promise<{claim?:string}>}){const {workspace}=await pageWorkspace();const data=await loadDashboard(workspace.id);return <Claims data={data} initialId={(await searchParams).claim}/>;}
