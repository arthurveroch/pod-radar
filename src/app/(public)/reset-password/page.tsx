import {PublicPage} from "@/components/public-page/PublicPage";
import {AuthForm} from "@/components/auth/AuthForm";
export const metadata={title:"Set your new password",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{token?:string}>}){return <PublicPage title="Set your new password"><AuthForm mode="reset" token={(await searchParams).token}/></PublicPage>;}
