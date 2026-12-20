import Link from "next/link";
import {Logo,ButtonLink} from "../reusable-ui/ui";
import s from "./Landing.module.css";
export function Nav(){return <header className={s.nav}><div className={s.navInner}><Logo/><nav className={s.navLinks} aria-label="Main navigation"><Link href="/#how-it-works">How it works</Link><Link href="/pricing">Pricing</Link><Link href="/demo">Demo</Link></nav><div className={s.navActions}><Link href="/login">Sign in</Link><ButtonLink href="/free-order-audit">Get started</ButtonLink></div></div></header>;}
export function Footer(){return <footer className={s.footer}><div className={s.footerInner}><div><Logo/><p>Independent software, not affiliated with Printify. Monitoring signals are not guarantees of compensation.</p></div><div className={s.footerLinks}>{[["Printify","/integrations/printify"],["Blog","/blog"],["Contact","/contact"],["Privacy","/privacy"],["Terms","/terms"]].map(([label,href])=><Link key={href} href={href}>{label}</Link>)}</div></div></footer>;}
