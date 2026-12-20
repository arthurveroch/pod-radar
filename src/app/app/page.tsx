import { Overview } from "@/components/overview/Overview";
import {pageWorkspace} from "@/lib/session";
import {loadDashboard} from "@/models/dashboard";
export default async function Page(){const {workspace}=await pageWorkspace();const data=await loadDashboard(workspace.id);return <Overview data={data}/>;}
