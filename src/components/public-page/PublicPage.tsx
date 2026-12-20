import s from "./Page.module.css";
export function PublicPage({title,children}:{title:string;children:React.ReactNode}){return <article className={s.page}><h1>{title}</h1>{children}</article>;}
