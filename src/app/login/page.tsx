import Link from "next/link";
import { CakeSlice, ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  if (await auth()) redirect("/dashboard");
  return <main className="auth-page"><Link className="auth-brand" href="/"><span><CakeSlice size={18} /></span>CakeTogether</Link>
    <Link href="/" className="auth-back"><ArrowLeft size={14} /> Back to home</Link>
    <section className="auth-card"><div className="auth-card-top"><span className="tiny-label">There’s a seat for you</span><h1>Welcome <em>back.</em></h1><p>Sign in to pick up where the good times left off.</p></div><LoginForm /><div className="auth-switch">New around here? <Link href="/register">Create an account</Link></div></section>
    <p className="auth-footnote">Distance doesn’t stop celebrations. <span>♡</span></p>
  </main>;
}
