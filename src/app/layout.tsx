import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={title:{default:"POD Radar — Order monitoring for Printify sellers",template:"%s | POD Radar"},description:"Detect delayed orders, manage eligible supplier claims and track your refunds.",robots:{index:true,follow:true}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
