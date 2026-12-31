"use client";

import { useActionState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { registerUser } from "@/app/register/actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerUser, {});
  return <form className="auth-form" action={action}>
    <label>Your name<input autoComplete="name" name="name" type="text" minLength={2} maxLength={48} placeholder="How your friends know you" required /></label>
    <label>Email address<input autoComplete="email" name="email" type="email" placeholder="you@example.com" required /></label>
    <label>Password<input autoComplete="new-password" name="password" type="password" minLength={12} maxLength={72} placeholder="At least 12 characters" required /></label>
    <p className="password-hint">Use 12 or more characters to keep your account secure.</p>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <button className="auth-submit" disabled={pending}>{pending ? <LoaderCircle className="spin" size={16} /> : <>Create account <ArrowRight size={16} /></>}</button>
  </form>;
}
