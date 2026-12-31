import Link from "next/link";
import { CakeSlice, ArrowLeft } from "lucide-react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function RegisterPage() {
  if (await auth()) redirect("/dashboard");
  return <main className="auth-page"><Link className="auth-brand" href="/"><span><CakeSlice size={18} /></span>CakeTogether</Link>
    <Link href="/" className="auth-back"><ArrowLeft size={14} /> Back to home</Link>
    <section className="auth-card"><div className="auth-card-top"><span className="tiny-label">Make a little room for joy</span><h1>Come on <em>in.</em></h1><p>Create an account to keep your celebrations close.</p></div><RegisterForm /><div className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></div></section>
    <p className="auth-footnote">Distance doesn’t stop celebrations. <span>♡</span></p>
  </main>;
}
