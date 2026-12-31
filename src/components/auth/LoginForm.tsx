"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const result = await signIn("credentials", {
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
        redirect: false,
        callbackUrl: "/dashboard",
      });
      if (result?.error) setError("That email and password didn’t match. Try again.");
      else router.push(result?.url ?? "/dashboard");
    } catch {
      setError("We couldn’t reach sign-in right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function guestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const result = await signIn("guest", { name: String(data.get("guestName") ?? ""), redirect: false, callbackUrl: "/dashboard" });
      if (result?.error) setError("Please enter a name between 2 and 32 characters.");
      else router.push(result?.url ?? "/dashboard");
    } catch {
      setError("We couldn’t start a guest session right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-forms">
    <form className="auth-form" onSubmit={submit}>
      <label>Email address<input autoComplete="email" name="email" type="email" placeholder="you@example.com" required /></label>
      <label>Password<input autoComplete="current-password" name="password" type="password" placeholder="Your password" required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <>Sign in <ArrowRight size={16} /></>}</button>
    </form>
    <div className="auth-divider"><span>or drop in as a guest</span></div>
    <form className="guest-form" onSubmit={guestSubmit}>
      <label className="sr-only" htmlFor="guestName">Your name</label>
      <input id="guestName" name="guestName" type="text" minLength={2} maxLength={32} placeholder="What should we call you?" required />
      <button className="guest-submit" disabled={busy}>Join as guest <ArrowRight size={15} /></button>
    </form>
  </div>;
}
