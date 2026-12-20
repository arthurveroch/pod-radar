import {Billing} from "@/components/billing/Billing";
import {pageWorkspace} from "@/lib/session";
export default async function Page(){const {workspace}=await pageWorkspace();return <Billing status={workspace.subscriptionStatus} configured={!!(process.env.STRIPE_SECRET_KEY&&process.env.STRIPE_PRICE_ID)}/>;}
