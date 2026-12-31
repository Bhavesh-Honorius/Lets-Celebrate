"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CakeSlice, Check, LockKeyhole, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { createCelebration, type CreateCelebrationResult } from "@/app/create/settings/actions";
import { defaultCakeConfig, type CakeConfig } from "@/features/cake-studio/types";
import { cakeConfigSchema } from "@/features/cake-studio/validation";

const draftKey = "caketogether.studio-draft.v1";
const occasions = ["Birthday", "Anniversary", "Graduation", "Wedding", "Achievement", "Farewell", "Festival", "Other"];

export default function CelebrationSetup({ defaultHostName }: { defaultHostName: string }) {
  const [state, action, pending] = useActionState<CreateCelebrationResult, FormData>(createCelebration, {});
  const [cake, setCake] = useState<CakeConfig>(defaultCakeConfig);
  const [loaded, setLoaded] = useState(false);
  const [recipientName, setRecipientName] = useState(defaultCakeConfig.recipientName);
  const [title, setTitle] = useState(`${defaultCakeConfig.recipientName}'s celebration`);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = cakeConfigSchema.safeParse(JSON.parse(saved));
        if (parsed.success) {
          setCake(parsed.data);
          setRecipientName(parsed.data.recipientName);
          setTitle(`${parsed.data.recipientName || "A lovely day"}'s celebration`);
        }
      }
    } catch { localStorage.removeItem(draftKey); }
    setLoaded(true);
  }, []);

  return <main className="setup-page">
    <header className="studio-header"><Link className="studio-brand" href="/"><span className="brand-mark"><CakeSlice size={18} /></span><span>Cake<span className="brand-light">Together</span></span></Link><div className="studio-crumb"><span>CREATE</span><i /> Celebration setup</div><Link href="/create" className="studio-close"><ArrowLeft size={14} /> Back to cake studio</Link></header>
    <div className="setup-wrap"><div className="setup-intro"><span className="tiny-label">One more little thing</span><h1>Set the table<br />for <em>everyone.</em></h1><p>Name your celebration and choose how your guests can join. Your cake is ready to come along.</p></div>
      <form action={action} className="setup-form">
        <input type="hidden" name="cake" value={JSON.stringify(cake)} />
        <section className="setup-card"><div className="setup-card-head"><span>01</span><div><h2>The occasion</h2><p>Give everyone a reason to gather.</p></div></div><div className="setup-fields"><label>Celebration title<input name="title" required minLength={2} maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A birthday to remember" /></label><label>Celebrating<input name="recipientName" required minLength={1} maxLength={40} value={recipientName} onChange={(event) => { setRecipientName(event.target.value); setCake((current) => ({ ...current, recipientName: event.target.value })); }} /></label><label>Occasion<select name="occasion" defaultValue="Birthday">{occasions.map((occasion) => <option key={occasion} value={occasion}>{occasion}</option>)}</select></label><label>When are you celebrating?<input name="scheduledAt" type="datetime-local" /></label><label>Host name<input name="hostDisplayName" required minLength={2} maxLength={48} defaultValue={defaultHostName} /></label></div></section>
        <section className="setup-card"><div className="setup-card-head"><span>02</span><div><h2>How you’ll cut the cake</h2><p>Choose who gets to hold the virtual knife.</p></div></div><div className="setup-choice-row"><label className="setup-choice"><input type="radio" name="cuttingMode" value="host" defaultChecked /><span className="choice-radio" /><span><b>Host leads</b><small>You control the cake cutting.</small></span><ShieldCheck size={17} /></label><label className="setup-choice"><input type="radio" name="cuttingMode" value="collaborative" /><span className="choice-radio" /><span><b>Cut together</b><small>Guests can join the cutting.</small></span><UsersRound size={17} /></label></div></section>
        <section className="setup-card"><div className="setup-card-head"><span>03</span><div><h2>Room access</h2><p>Share a private link with the people you invite.</p></div></div><div className="setup-choice-row access-choices"><label className="setup-choice"><input type="radio" name="privacy" value="link" defaultChecked /><span className="choice-radio" /><span><b>Anyone with the link</b><small>Guests can join directly.</small></span><ArrowRight size={16} /></label><label className="setup-choice"><input type="radio" name="privacy" value="private" /><span className="choice-radio" /><span><b>Host approval</b><small>Guests wait for you to let them in.</small></span><LockKeyhole size={16} /></label></div><label className="setup-inline-field">Room password <span className="optional-tag">optional · 4–64 characters</span><input name="password" type="password" minLength={4} maxLength={64} autoComplete="new-password" placeholder="Add a little extra privacy" /></label><label className="setup-check"><input name="hostApproval" type="checkbox" /><span><Check size={11} /></span><span><b>Approve guests before they enter</b><small>You can let them in from the celebration room.</small></span></label><label className="setup-check"><input name="surpriseMode" type="checkbox" /><span><Check size={11} /></span><span><b>Keep the cake reveal a surprise</b><small>The cake stays hidden until you reveal it.</small></span></label><label className="setup-inline-field">Guest limit <span className="optional-tag">including you</span><select name="maxParticipants" defaultValue="30">{[5, 10, 20, 30, 40, 50].map((count) => <option key={count} value={count}>{count} people</option>)}</select></label></section>
        <section className="setup-cake-summary"><div className="setup-mini-cake"><CakeSlice size={23} /></div><div><span className="tiny-label">YOUR CAKE DRAFT</span><p>{cake.layers} {cake.layers === 1 ? "layer" : "layers"} · {cake.flavor} · {cake.shape}</p><small>{loaded ? "Draft loaded from this device" : "Loading your cake draft"}</small></div><Link href="/create">Edit cake</Link></section>
        {state.error && <p className="setup-error" role="alert">{state.error}</p>}
        <div className="setup-submit-row"><Link href="/create" className="setup-back"><ArrowLeft size={14} /> Back to cake</Link><button className="button button-primary" disabled={pending}>{pending ? "Preparing your room…" : <>Create celebration <ArrowRight size={16} /></>}</button></div>
      </form>
    </div>
    <footer className="setup-footer"><span><Sparkles size={13} /> Your celebration starts when everyone arrives.</span><span>Setup · 2 of 3</span></footer>
  </main>;
}
