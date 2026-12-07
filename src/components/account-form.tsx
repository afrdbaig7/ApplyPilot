"use client";
import { useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import {destination} from "@/lib/destinations";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
export function AccountForm({ signup, google, error, next, refCode, origin }: { next?:string; refCode?:string; origin?:string; signup?: boolean; google: boolean; error?: boolean }) {
  const dialog=useRef<HTMLDialogElement>(null);
  const router=useRouter();
  useEffect(()=>{
    const element=dialog.current;
    element?.showModal();
    return ()=>element?.close();
  },[]);
  const target=destination(next);
  const suffix=next?"?next="+encodeURIComponent(next):"";
  const [message, setMessage] = useState(error ? "Sign-in could not be completed. Try your original sign-in method." : "");
  const [busy, setBusy] = useState(false);
  return <dialog ref={dialog} className="account-dialog" aria-labelledby="account-heading" onCancel={event=>{event.preventDefault();router.push("/");}}><section className="account-card">
    <Link href="/" aria-label="Close and return to homepage" className="account-close"><X size={18}/></Link>
    <h1 id="account-heading">{signup ? "Create your account" : "Welcome back"}</h1>
    <p>Save your resumes and track your applications.</p>
    <button className="secondary" disabled={!google || busy} onClick={() => { if(origin && new URL(origin).origin!==location.origin){location.assign(new URL(location.pathname+location.search,origin));return;} void signIn("google", { callbackUrl: target }); }}>Continue with Google</button>
    {!google && <small>Google sign-in is waiting for configuration.</small>}
    <form onSubmit={async event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setBusy(true); setMessage("");
      try {
        if (signup) {
          const { register } = await import("@/app/signup/actions");
          const issue = await register(data);
          if (issue) { setMessage(issue); return; }
        }
        const result = await signIn("credentials", { email: data.get("email"), password: data.get("password"), redirect: false, callbackUrl: target });
        if (result?.ok && !result.error) window.location.assign(target);
        else setMessage("Unable to sign in. Check your details or use your original sign-in method.");
      } catch { setMessage("The service is unavailable. Please try again."); }
      finally { setBusy(false); }
    }}>
      {signup && refCode && <input type="hidden" name="ref" value={refCode} />}
      <label>Email<input required type="email" maxLength={254} name="email" autoComplete="email" /></label>
      <label>Password<input required type="password" name="password" minLength={signup ? 12 : 1} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} /></label>
      {signup && <small>Use at least 12 characters.</small>}
      {!signup && <small><Link href="/forgot-password">Forgot password?</Link></small>}
      {message && <p role="alert">{message}</p>}
      <button disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
    </form>
    <Link href={(signup ? "/login" : "/signup")+suffix}>{signup ? "Already registered? Log in" : "New to ApplyPilot? Create an account"}</Link>
  </section></dialog>;
}
