import {Card,ButtonLink,ui} from "../reusable-ui/ui";
import type {DashboardData} from "@/models/order";
export function Onboarding({data,enabled}:{data:DashboardData;enabled:boolean}){
 const connected=!!data.sync,selected=data.shops.some(s=>s.selected),ready=!!data.sync?.lastSyncAt;
 return <Card><div className={ui.stack}><h2>Start your free order audit</h2><p>No payment required. Review your accessible order history and investigate exceptions.</p><ol>
  <li>{connected?"✓ ":""}Connect an authorized Printify account (read-only).</li>
  <li>{selected?"✓ ":""}Choose and save the shop to monitor.</li>
  <li>{ready?"✓ ":""}Run the first audit and review detected incidents.</li>
 </ol>{!enabled&&<p>Live connection is disabled while private-beta access is being validated. You can explore the demo without credentials.</p>}<div className={ui.actions}><ButtonLink href="/app/settings">Open connection settings</ButtonLink><ButtonLink href="/demo" variant="secondary">Explore demo</ButtonLink></div></div></Card>;
}
