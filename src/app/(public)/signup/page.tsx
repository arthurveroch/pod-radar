import {PublicPage} from "@/components/public-page/PublicPage";
import {AuthForm} from "@/components/auth/AuthForm";
export const metadata={title:"Create your account",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Create your account"><AuthForm mode="signup"/></PublicPage>;}
