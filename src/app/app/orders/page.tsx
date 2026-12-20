import { Orders } from "@/components/orders/Orders";
import {pageWorkspace} from "@/lib/session";
import {loadDashboard} from "@/models/dashboard";
export default async function Page(){const {workspace}=await pageWorkspace();const data=await loadDashboard(workspace.id);return <Orders data={data}/>;}
