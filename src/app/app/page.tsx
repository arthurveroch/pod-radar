import {Overview} from "@/components/overview/Overview";
import {Onboarding} from "@/components/overview/Onboarding";
import {pageWorkspace} from "@/lib/session";
import {loadDashboard} from "@/models/dashboard";
export default async function Page(){const {workspace}=await pageWorkspace();const data=await loadDashboard(workspace.id);return <>{!data.orders.length&&<Onboarding data={data} enabled={process.env.PRINTIFY_BETA_ENABLED==="true"}/> }<Overview data={data}/></>;}
