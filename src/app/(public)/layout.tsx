import {Nav,Footer} from "@/components/landing/Nav";
export default function Layout({children}:{children:React.ReactNode}){return <><Nav/><main>{children}</main><Footer/></>;}
