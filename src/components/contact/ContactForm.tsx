"use client";
import {useState} from "react";
import {post} from "@/lib/client-api";
import {Button,Card,ui} from "../reusable-ui/ui";
export function ContactForm(){const [feedback,setFeedback]=useState(""),[busy,setBusy]=useState(false);return <Card><form className={ui.form} onSubmit={async e=>{e.preventDefault();const form=e.currentTarget, values=new FormData(form);setBusy(true);try{await post("/api/contact",{email:values.get("email"),message:values.get("message"),website:values.get("website")});setFeedback("Message sent.");form.reset();}catch(e){setFeedback((e as Error).message);}finally{setBusy(false);}}}><label>Email<input name="email" type="email" required/></label><label>Message<textarea name="message" minLength={10} maxLength={2000} required/></label><label hidden>Website<input name="website" tabIndex={-1} autoComplete="off"/></label><Button disabled={busy}>{busy?"Sending…":"Send message"}</Button>{feedback&&<p role="status">{feedback}</p>}</form></Card>;}
