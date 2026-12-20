import {Shell} from "@/components/reusable-ui/Shell";
export const metadata={title:"Interactive demo"};
export default function Layout({children}:{children:React.ReactNode}){return <Shell demo>{children}</Shell>;}
