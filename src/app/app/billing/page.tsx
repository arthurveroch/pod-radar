import {billingConfigured} from "@/services/billing";
import {Billing} from "@/components/billing/Billing";
import {pageWorkspace} from "@/lib/session";
export default async function Page(){const {workspace}=await pageWorkspace();return <Billing status={workspace.subscriptionStatus} configured={billingConfigured()} hasCustomer={!!workspace.stripeCustomerId}/>;}
