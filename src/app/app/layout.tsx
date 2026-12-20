import {pageWorkspace} from "@/lib/session";
import {Shell} from "@/components/reusable-ui/Shell";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}){const {user}=await pageWorkspace();return <Shell email={user.email}>{children}</Shell>;}
