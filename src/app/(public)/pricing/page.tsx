import {PublicPage} from "@/components/public-page/PublicPage";
import {PriceCard} from "@/components/landing/Landing";
export const metadata={title:"Pricing"};
export default function Page(){return <PublicPage title="Simple pricing. Start free."><p>Audit up to 250 orders in one shop across up to 90 days, with no credit card. The Pro plan is proposed for private beta and may change before public launch.</p><PriceCard/></PublicPage>;}
