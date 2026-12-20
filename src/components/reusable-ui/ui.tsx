import Link from "next/link";
import {Radar} from "lucide-react";
import s from "./ui.module.css";
export {s as ui};
export function Logo(){return <Link href="/" className={s.logo}><span className={s.logoIcon}><Radar size={22}/></span>POD Radar</Link>;}
export function Button({children,variant="primary",...props}:React.ButtonHTMLAttributes<HTMLButtonElement>&{variant?:"primary"|"secondary"|"dark"|"danger"}){return <button {...props} className={[s.button,s[variant],props.className].filter(Boolean).join(" ")}>{children}</button>;}
export function ButtonLink({children,href,variant="primary"}:{children:React.ReactNode;href:string;variant?:"primary"|"secondary"|"dark"}){return <Link href={href} className={[s.button,s[variant]].filter(Boolean).join(" ")}>{children}</Link>;}
export function Badge({value}:{value:string}){return <span className={s.badge+" "+(s[value]??"")}>{value.replaceAll("_"," ")}</span>;}
export function Card({children}:{children:React.ReactNode}){return <section className={s.card}>{children}</section>;}
export function Heading({title,subtitle,children}:{title:string;subtitle:string;children?:React.ReactNode}){return <div className={s.heading}><div><h1>{title}</h1><p>{subtitle}</p></div>{children}</div>;}
export function Empty({title,description,href="/app/settings"}:{title:string;description:string;href?:string}){return <Card><div className={s.empty}><h3>{title}</h3><p>{description}</p><ButtonLink href={href}>Connect your store</ButtonLink></div></Card>;}
