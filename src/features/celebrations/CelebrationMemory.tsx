"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, CakeSlice, Heart, Sparkles, UsersRound } from "lucide-react";
import type { CakeConfig } from "@/features/cake-studio/types";

const CakeViewport = dynamic(() => import("@/features/cake-studio/CakeViewport"), { ssr: false, loading: () => <div className="memory-cake-loading">Preparing the cake…</div> });

type MemoryProps = {
  title: string;
  recipientName: string;
  hostName: string;
  occasion: string;
  savedAt: string;
  cake: CakeConfig;
  cut: boolean;
  participants: { displayName: string; role: string }[];
  wishes: { displayName: string; message: string }[];
  reactions: { emoji: string; displayName: string }[];
  publicId: string;
};

export default function CelebrationMemory({ title, recipientName, hostName, occasion, savedAt, cake, cut, participants, wishes, reactions, publicId }: MemoryProps) {
  const reactionCounts = [...new Set(reactions.map((reaction) => reaction.emoji))].map((emoji) => ({ emoji, count: reactions.filter((reaction) => reaction.emoji === emoji).length }));
  return <main className="memory-page">
    <header className="memory-header"><Link href={`/celebrate/${publicId}`}><ArrowLeft size={15} /> Back to celebration</Link><span className="room-brand"><span className="brand-mark"><CakeSlice size={17} /></span>CakeTogether</span></header>
    <section className="memory-hero"><span className="tiny-label">A CELEBRATION TO REMEMBER</span><h1>{title}</h1><p>For <em>{recipientName}</em> · {occasion}</p><span>Hosted by {hostName} · Saved {new Date(savedAt).toLocaleDateString()}</span></section>
    <div className="memory-layout"><section className="memory-cake-card"><div className="memory-cake"><CakeViewport config={cake} candlesLit={false} cut={cut} separation={cut ? 0.76 : 0} knifeProgress={null} interactionLocked /></div><p><CakeSlice size={15} /> {cake.layers} {cake.layers === 1 ? "layer" : "layers"} · {cake.flavor} · {cake.shape}{cut ? " · cake cut together" : ""}</p></section>
      <aside className="memory-aside"><section className="memory-card"><h2><UsersRound size={16} /> Around the table</h2><div className="memory-people">{participants.map((person, index) => <span key={`${person.displayName}-${index}`}>{person.displayName}{person.role === "host" ? " · Host" : ""}</span>)}</div></section>
        <section className="memory-card"><h2><Heart size={16} /> Wishes from everyone</h2>{wishes.length ? wishes.map((wish, index) => <blockquote key={`${wish.displayName}-${index}`}><p>“{wish.message}”</p><cite>— {wish.displayName}</cite></blockquote>) : <p className="memory-empty">The host saved this celebration without selecting any wishes.</p>}</section>
        <section className="memory-card"><h2><Sparkles size={16} /> Reactions shared</h2>{reactionCounts.length ? <div className="memory-reactions">{reactionCounts.map(({ emoji, count }) => <span key={emoji}>{emoji} <b>{count}</b></span>)}</div> : <p className="memory-empty">No reactions were saved.</p>}</section>
      </aside></div>
    <footer className="memory-footer">Distance doesn’t stop celebrations. <i>♡</i></footer>
  </main>;
}
