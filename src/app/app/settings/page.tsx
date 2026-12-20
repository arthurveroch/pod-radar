import {Settings} from "@/components/settings/Settings";
import {pageWorkspace} from "@/lib/session";
import {loadDashboard} from "@/models/dashboard";
export default async function Page(){const {workspace}=await pageWorkspace();return <Settings data={await loadDashboard(workspace.id)} enabled={process.env.PRINTIFY_BETA_ENABLED==="true"} preferences={{alertEmail:workspace.alertEmail,dailyDigest:workspace.dailyDigest,timezone:workspace.timezone}}/>;}
