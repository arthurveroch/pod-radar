"use client";
import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {authClient} from "@/lib/auth-client";
import {Button,Card,ui} from "../reusable-ui/ui";
export function AuthForm({mode,token}:{mode:"login"|"signup"|"forgot"|"reset";token?:string}){const [feedback,setFeedback]=useState(""),[busy,setBusy]=useState(false);const router=useRouter();
 return <Card><form className={ui.form} onSubmit={async e=>{e.preventDefault();const v=new FormData(e.currentTarget);setBusy(true);setFeedback("");try{const email=String(v.get("email")??""),password=String(v.get("password")??"");
  if(mode==="signup"){const {error}=await authClient.signUp.email({name:String(v.get("name")),email,password,callbackURL:"/app"});if(error)throw new Error(error.message);setFeedback("Check your inbox to verify your email.");}
  if(mode==="login"){const {error}=await authClient.signIn.email({email,password,callbackURL:"/app"});if(error)throw new Error(error.message);router.push("/app");router.refresh();}
  if(mode==="forgot"){await authClient.requestPasswordReset({email,redirectTo:window.location.origin+"/reset-password"});setFeedback("If the account exists, a reset link has been requested.");}
  if(mode==="reset"){if(!token)throw new Error("Reset token missing.");const {error}=await authClient.resetPassword({newPassword:password,token});if(error)throw new Error(error.message);router.push("/login");}
 }catch(e){setFeedback((e as Error).message||"Unable to continue.");}finally{setBusy(false);}}}>
 {mode==="signup"&&<label>Full name<input name="name" autoComplete="name" required/></label>}{mode!=="reset"&&<label>Email address<input name="email" type="email" autoComplete="email" required/></label>}{mode!=="forgot"&&<label>{mode==="reset"?"New password":"Password"}<input name="password" type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={mode==="login"?1:12} required/></label>}{mode==="signup"&&<p className={ui.muted}>Use at least 12 characters. By creating an account you accept the beta terms.</p>}<Button disabled={busy}>{busy?"Please wait…":{login:"Sign in",signup:"Create account",forgot:"Request reset link",reset:"Reset password"}[mode]}</Button>{feedback&&<p role="status" className={ui.notice}>{feedback}</p>}{mode==="login"&&<><Link className={ui.link} href="/forgot-password">Forgot password?</Link><Link className={ui.link} href="/signup">Create an account</Link></>}{mode==="signup"&&<Link href="/login" className={ui.link}>Already registered? Sign in</Link>}</form></Card>;}
