import {PublicPage} from "@/components/public-page/PublicPage";
import {AuthForm} from "@/components/auth/AuthForm";
export const metadata={title:"Sign in",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Sign in"><AuthForm mode="login"/></PublicPage>;}
