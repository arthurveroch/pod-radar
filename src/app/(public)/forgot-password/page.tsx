import {PublicPage} from "@/components/public-page/PublicPage";
import {AuthForm} from "@/components/auth/AuthForm";
export const metadata={title:"Reset your password",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Reset your password"><AuthForm mode="forgot"/></PublicPage>;}
