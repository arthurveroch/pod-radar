"use client";
import {usePathname,useRouter} from "next/navigation";
import Link from "next/link";
import {LayoutDashboard,ShoppingBag,TriangleAlert,Files,Wallet,Settings,CreditCard,LogOut} from "lucide-react";
import {Logo,Button,Badge,ButtonLink} from "./ui";
import {authClient} from "@/lib/auth-client";
import s from "./Shell.module.css";
export function Shell({children,demo=false,email}:{children:React.ReactNode;demo?:boolean;email?:string}){
 const path=usePathname(),router=useRouter();
 const links=[["Overview","",LayoutDashboard],["Orders","orders",ShoppingBag],["Incidents","incidents",TriangleAlert],["Claims","claims",Files],["Refunds","refunds",Wallet],["Settings","settings",Settings],["Billing","billing",CreditCard]] as const;
 const base=demo?"/demo":"/app";
 return <div className={s.layout}><aside className={s.sidebar}><Logo/><nav className={s.nav} aria-label="Workspace"><div className={s.navLabel}>Workspace</div>{links.filter(([,slug])=>!demo||!["settings","billing"].includes(slug)).map(([label,slug,Icon])=>{const url=base+(slug?"/"+slug:"");const active=slug?path.startsWith(url):path===url;return <Link key={slug} href={url} className={active?s.active:""} aria-current={active?"page":undefined}><Icon size={18}/>{label}</Link>})}</nav><div className={s.bottom}>{demo?<p>Explore a sample workspace without connecting a store.</p>:<Button variant="secondary" onClick={async()=>{await authClient.signOut();router.push("/login");router.refresh();}}><LogOut size={15}/> Sign out</Button>}</div></aside><div className={s.main}>{demo&&<div className={s.demoNotice}>Demo workspace — illustrative data only. No live orders or refunds.</div>}<header className={s.topbar}><div><strong>{demo?"Demo store":"Your workspace"}</strong> <Badge value={demo?"demo":"private beta"}/></div>{demo?<ButtonLink href="/free-order-audit">Get free audit</ButtonLink>:<small className={s.user}>{email}</small>}</header><main className={s.content}>{children}</main></div></div>;
}
