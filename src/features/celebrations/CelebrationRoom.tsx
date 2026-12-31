"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import { createClient, type PresenceMessage } from "@ably/pubsub-device";
import { ArrowRight, CakeSlice, Check, Copy, DoorOpen, Flame, Heart, LockKeyhole, LockKeyholeOpen, MessageCircle, Scissors, Share2, Sparkles, UsersRound, Wind } from "lucide-react";
import type { CakeConfig } from "@/features/cake-studio/types";
import { approveParticipant, createWish, joinCelebration, revealCelebration, saveCelebrationMemory, sendReaction, setRoomLocked, updateCakePhase } from "@/app/celebrate/[celebrationId]/actions";

const CakeViewport = dynamic(() => import("@/features/cake-studio/CakeViewport"), { ssr: false, loading: () => <div className="room-cake-loading">Bringing your cake to the table…</div> });

type RoomInfo = {
  publicId: string;
  title: string;
  recipientName: string;
  occasion: string;
  hostId: string;
  hostDisplayName: string;
  cuttingMode: "host" | "collaborative";
  privacy: "link" | "private";
  hasPassword: boolean;
  hostApproval: boolean;
  locked: boolean;
  surpriseMode: boolean;
  revealed: boolean;
  maxParticipants: number;
  status: "waiting" | "ended";
  candlesLit: boolean;
  candlesExtinguished: boolean;
  cut: boolean;
  cake: CakeConfig;
  participants: { participantId: string; displayName: string; role: "host" | "guest"; status: "approved" | "pending" }[];
  scheduledAt: string | null;
  wishes: { id: string; participantId: string; displayName: string; message: string; createdAt: string; selected: boolean }[];
  reactions: { id: string; participantId: string; displayName: string; emoji: string; createdAt: string }[];
  memorySaved: boolean;
};
type RoomUser = { id: string; name: string; isGuest: boolean } | null;

export default function CelebrationRoom({ room, user }: { room: RoomInfo; user: RoomUser }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [guestName, setGuestName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [candlesLit, setCandlesLit] = useState(room.candlesLit);
  const [cakeCut, setCakeCut] = useState(room.cut);
  const [knifeProgress, setKnifeProgress] = useState<number | null>(null);
  const [separation, setSeparation] = useState(room.cut ? 0.76 : 0);
  const [armedForCut, setArmedForCut] = useState(false);
  const [onlineIds, setOnlineIds] = useState<string[]>([]);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [wishText, setWishText] = useState("");
  const [socialBusy, setSocialBusy] = useState(false);
  const [selectedWishIds, setSelectedWishIds] = useState<string[]>(room.wishes.filter((wish) => wish.selected).map((wish) => wish.id));
  const [shareOpen, setShareOpen] = useState(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const isHost = user?.id === room.hostId;
  const participant = user ? room.participants.find((item) => item.participantId === user.id) : undefined;
  const approved = isHost || participant?.status === "approved";
  const pending = participant?.status === "pending";
  const revealNeeded = room.surpriseMode && !room.revealed;
  const canSeeCake = !revealNeeded || isHost;
  const approvedParticipants = room.participants.filter((item) => item.status === "approved");
  const pendingParticipants = room.participants.filter((item) => item.status === "pending");
  const canCut = approved && (isHost || room.cuttingMode === "collaborative");

  useEffect(() => {
    if (!user || !approved) { setOnlineIds([]); setConnectionStatus("disconnected"); return; }
    let active = true;
    const client = createClient({ authUrl: `/api/ably/token?roomId=${encodeURIComponent(room.publicId)}` });
    const channel = client.channels.get(`celebration:${room.publicId}`);
    const refreshPresence = async () => {
      try {
        const members = await channel.presence.get();
        if (active) setOnlineIds([...new Set(members.map((member: PresenceMessage) => member.clientId).filter((id): id is string => Boolean(id)))]);
      } catch { if (active) setConnectionStatus("reconnecting"); }
    };
    const onPresence = () => { void refreshPresence(); };
    const onRoomUpdate = (message: { data?: { actorId?: string } }) => {
      if (message.data?.actorId !== user.id) router.refresh();
    };
    client.connection.on((state) => {
      if (!active) return;
      setConnectionStatus(state.current);
      if (state.current === "connected") router.refresh();
    });
    void (async () => {
      try {
        await channel.subscribe("room.updated", onRoomUpdate);
        await channel.presence.subscribe(onPresence);
        await channel.presence.enter({ displayName: user.name, role: isHost ? "host" : "guest" });
        await refreshPresence();
      } catch {
        if (active) setConnectionStatus("unavailable");
      }
    })();
    return () => {
      active = false;
      channel.unsubscribe("room.updated", onRoomUpdate);
      channel.presence.unsubscribe(onPresence);
      void channel.presence.leave().catch(() => undefined);
      client.close();
    };
  }, [room.publicId, user, approved, isHost, router]);

  async function candleAction(action: "light" | "extinguish") {
    setBusy(true); setError("");
    const result = await updateCakePhase(room.publicId, action);
    if (result.error) setError(result.error);
    else {
      setCandlesLit(action === "light");
      setNotice(result.synced === false ? "Saved to the room. Live sync is unavailable; guests can refresh to catch up." : "");
    }
    setBusy(false);
  }

  async function startCut() {
    if (!armedForCut) { setError(""); setArmedForCut(true); return; }
    setArmedForCut(false);
    setBusy(true); setError("");
    const result = await updateCakePhase(room.publicId, "cut");
    if (result.error) { setError(result.error); setBusy(false); return; }
    if (result.synced === false) setNotice("The cake cut is saved. Live sync is unavailable; guests can refresh to catch up.");
    setCakeCut(true);
    setKnifeProgress(0);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = (duration: number, update: (progress: number) => void) => new Promise<void>((resolve) => {
      if (reducedMotion) { update(1); resolve(); return; }
      const startedAt = performance.now();
      const frame = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        update(progress);
        if (progress < 1) window.requestAnimationFrame(frame); else resolve();
      };
      window.requestAnimationFrame(frame);
    });
    await animate(1050, (progress) => setKnifeProgress(progress));
    setKnifeProgress(null);
    await animate(650, (progress) => setSeparation(progress * 0.76));
    setBusy(false);
  }

  function beginCutGesture(event: PointerEvent<HTMLDivElement>) {
    if (!armedForCut) return;
    dragStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function finishCutGesture(event: PointerEvent<HTMLDivElement>) {
    const start = dragStart.current;
    dragStart.current = null;
    if (!armedForCut || !start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 55) {
      setError("Swipe across the cake to make a clear cut.");
      return;
    }
    void startCut();
  }

  async function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (!user) {
        const guest = await signIn("guest", { name: guestName, redirect: false });
        if (guest?.error) { setError("Enter a name between 2 and 32 characters."); return; }
      }
      const result = await joinCelebration(room.publicId, password);
      if (result.error) setError(result.error);
      else if (result.status === "pending") { setNotice(result.synced === false ? "Your request is saved. Live sync is unavailable; refresh after the host approves you." : "Your request is with the host."); router.refresh(); }
      else { setNotice(result.synced === false ? "You’re in. Live sync is unavailable; refresh to catch room changes." : "You’re in. Welcome to the celebration!"); router.refresh(); }
    } catch {
      setError("We couldn’t join this celebration. Refresh the page and try again.");
    } finally { setBusy(false); }
  }

  async function toggleLock() {
    setError("");
    const result = await setRoomLocked(room.publicId, !room.locked);
    if (result.error) setError(result.error); else { if (result.synced === false) setNotice("Saved. Live sync is unavailable; guests can refresh to catch up."); router.refresh(); }
  }

  async function reveal() {
    setBusy(true); setError("");
    const result = await revealCelebration(room.publicId);
    if (result.error) setError(result.error); else { if (result.synced === false) setNotice("Saved. Live sync is unavailable; guests can refresh to catch up."); router.refresh(); }
    setBusy(false);
  }

  async function moderate(participantId: string, approve: boolean) {
    const result = await approveParticipant(room.publicId, participantId, approve);
    if (result.error) setError(result.error); else { if (result.synced === false) setNotice("Saved. Live sync is unavailable; guests can refresh to catch up."); router.refresh(); }
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1700);
    } catch { setError("Copy the celebration link from your browser address bar to share it."); }
  }

  async function postWish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSocialBusy(true); setError("");
    const result = await createWish(room.publicId, wishText);
    if (result.error) setError(result.error);
    else { setWishText(""); router.refresh(); }
    setSocialBusy(false);
  }

  async function react(emoji: string) {
    const result = await sendReaction(room.publicId, emoji);
    if (result.error) setError(result.error); else router.refresh();
  }

  async function saveMemory() {
    setSocialBusy(true); setError("");
    const result = await saveCelebrationMemory(room.publicId, selectedWishIds);
    if (result.error) setError(result.error); else { setNotice(result.synced === false ? "Memory saved. Live sync is unavailable." : "Your celebration memory is saved."); router.refresh(); }
    setSocialBusy(false);
  }

  function nativeShare() {
    setShareOpen(false);
    if (navigator.share) void navigator.share({ title: room.title, text: `Celebrate ${room.recipientName} with us on CakeTogether`, url: window.location.href }).catch(() => undefined);
    else void share();
  }

  function whatsappShare() {
    setShareOpen(false);
    const text = `${room.title} · Celebrate ${room.recipientName} with us: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  const latestWishes = [...room.wishes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const latestReactions = [...room.reactions].slice(-5);

  return <main className="room-page">
    <header className="room-header"><Link href="/" className="room-brand"><span className="brand-mark"><CakeSlice size={17} /></span>CakeTogether</Link><div className="room-title"><span className="room-live-dot" />{room.title}</div><div className="room-header-actions"><span className="room-participant-count"><UsersRound size={14} /> {connectionStatus === "connected" ? `${onlineIds.length} online` : `${approvedParticipants.length} joined`}</span><button className="room-share" onClick={() => setShareOpen(!shareOpen)}><Share2 size={14} />Share</button>{shareOpen && <div className="share-menu"><button onClick={share}><Copy size={14} />{copied ? "Copied" : "Copy invitation link"}</button><button onClick={nativeShare}><Share2 size={14} />Share invitation</button><button onClick={whatsappShare}><MessageCircle size={14} />Share on WhatsApp</button></div>}</div></header>
    <div className="room-body"><section className="room-stage"><div className="room-stage-heading"><span className="tiny-label">{room.occasion.toUpperCase()} CELEBRATION</span><h1>For <em>{room.recipientName}</em></h1><p>{room.hostDisplayName} brought everyone together for this moment.</p></div>
      <div className={`room-canvas-area ${armedForCut ? "gesture-armed" : ""}`} onPointerDown={beginCutGesture} onPointerUp={finishCutGesture} onPointerCancel={() => { dragStart.current = null; }} onContextMenu={(event) => { if (armedForCut) event.preventDefault(); }}>{canSeeCake ? <CakeViewport config={room.cake} candlesLit={candlesLit} cut={cakeCut} separation={separation} knifeProgress={knifeProgress} interactionLocked={armedForCut} /> : <div className="surprise-cover"><div className="surprise-mark">✧</div><span className="tiny-label">A LITTLE SURPRISE IS WAITING</span><h2>The cake reveal<br />is just around the corner.</h2><p>The host will reveal the cake when everyone is ready.</p></div>}{armedForCut && <div className="gesture-hint"><Scissors size={16} /> Swipe across the cake to cut</div>}<div className="room-canvas-caption"><CakeSlice size={15} /> {room.cake.layers} {room.cake.layers === 1 ? "layer" : "layers"} · {room.cake.flavor} · {room.cake.shape}</div></div>
      {error && <p className="room-alert" role="alert">{error}</p>}{notice && <p className="room-notice" role="status">{notice}</p>}
    </section>
    <aside className="room-sidebar"><section className="room-side-card"><div className="room-side-title"><div><span className="tiny-label">AROUND THE TABLE</span><h2>Guests</h2></div><span className="guest-count">{connectionStatus === "connected" ? `${onlineIds.length} online` : `${approvedParticipants.length}/${room.maxParticipants}`}</span></div><div className="room-guest-list">{approvedParticipants.map((item) => <div className="room-guest" key={item.participantId}><span className={`guest-avatar ${item.role === "host" ? "host-avatar" : ""}`}>{item.displayName.slice(0, 1).toUpperCase()}</span><span>{item.displayName}{item.role === "host" && <small>Host</small>}</span><i aria-label={onlineIds.includes(item.participantId) ? "Online" : "Offline"} className={`guest-presence ${onlineIds.includes(item.participantId) ? "is-online" : ""}`} /></div>)}</div>
      {isHost && pendingParticipants.length > 0 && <div className="pending-requests"><span className="tiny-label">WAITING FOR APPROVAL</span>{pendingParticipants.map((item) => <div className="pending-guest" key={item.participantId}><span>{item.displayName}</span><button onClick={() => moderate(item.participantId, true)} aria-label={`Approve ${item.displayName}`}><Check size={14} /></button><button onClick={() => moderate(item.participantId, false)} aria-label={`Decline ${item.displayName}`}>×</button></div>)}</div>}
      {!approved && !pending && <form className="room-join-form" onSubmit={handleJoin}>{!user && <label>Your name<input value={guestName} onChange={(event) => setGuestName(event.target.value)} minLength={2} maxLength={32} required placeholder="What should we call you?" /></label>}{room.hasPassword && <label>Room password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} maxLength={64} required placeholder="Enter the host’s password" /></label>}<button className="room-join-button" disabled={busy}>{busy ? "Joining…" : room.hostApproval || room.privacy === "private" ? <>Ask to join <ArrowRight size={15} /></> : <>Join celebration <ArrowRight size={15} /></>}</button><small>{!user && <>Joining as a guest · <Link href="/login">Sign in instead</Link></>}</small></form>}
      {pending && <div className="approval-wait"><LockKeyhole size={17} /><p>Your request is waiting for the host. Keep this page open and refresh after they approve you.</p></div>}
      </section>
      <section className="room-side-card room-controls"><span className="tiny-label">CELEBRATION DETAILS</span><div className="room-detail"><span>Cutting style</span><b>{room.cuttingMode === "host" ? "Host leads" : "Cut together"}</b></div><div className="room-detail"><span>Room access</span><b>{room.hasPassword ? "Password protected" : room.privacy === "private" ? "Host approval" : "Invite link"}</b></div>{approved && canCut && <div className="cake-phase-controls"><span className="tiny-label">THE CAKE MOMENT</span>{cakeCut ? <p className="cake-phase-done"><Check size={14} /> The cake has been cut. Your slice is ready.</p> : candlesLit ? <button className="room-tool-button" disabled={busy} onClick={() => candleAction("extinguish")}><Wind size={14} /> Blow out the candles</button> : room.candlesExtinguished ? <button className="room-tool-button cut-action" disabled={busy} onClick={startCut}><Scissors size={14} /> {busy ? "Cutting…" : "Cut the cake"}</button> : <button className="room-tool-button light-action" disabled={busy} onClick={() => candleAction("light")}><Flame size={14} /> Light the candles</button>}<small>Actions are saved to the room. Guests can refresh to catch up.</small></div>}{approved && !canCut && !cakeCut && <p className="host-cut-note">The host is leading this cake cutting.</p>}{isHost && <div className="host-tools">{room.surpriseMode && !room.revealed && <button className="room-tool-button reveal-button" disabled={busy} onClick={reveal}><Sparkles size={14} /> Reveal the cake</button>}<button className="room-tool-button" onClick={toggleLock}>{room.locked ? <><LockKeyholeOpen size={14} /> Unlock room</> : <><LockKeyhole size={14} /> Lock room</>}</button></div>}</section>
      {approved && <section className="room-side-card social-card"><div className="room-side-title"><div><span className="tiny-label">LEAVE A LITTLE LOVE</span><h2>Wishes & reactions</h2></div><Heart size={16} /></div><div className="reaction-row">{["❤️", "🎉", "🥳", "🎂", "🎊", "👏"].map((emoji) => <button key={emoji} onClick={() => void react(emoji)} aria-label={`Send ${emoji} reaction`}>{emoji}</button>)}</div>{latestReactions.length > 0 && <div className="reaction-feed" aria-live="polite">{latestReactions.map((item) => <span key={item.id} title={`${item.displayName} reacted`}>{item.emoji}</span>)}</div>}<form className="wish-form" onSubmit={postWish}><label htmlFor="room-wish">Write a wish</label><textarea id="room-wish" value={wishText} onChange={(event) => setWishText(event.target.value)} minLength={2} maxLength={240} placeholder="A little note for the guest of honor…" required /><button className="room-tool-button" disabled={socialBusy || !wishText.trim()}>Add to the memory wall</button></form><div className="wish-list">{latestWishes.length ? latestWishes.map((wish) => <article key={wish.id}><p>“{wish.message}”</p><small>— {wish.displayName}</small></article>) : <p className="wish-empty">The memory wall is waiting for its first wish.</p>}</div>{isHost && <div className="memory-save-controls"><span className="tiny-label">MEMORY WALL SELECTION</span>{room.wishes.map((wish) => <label key={wish.id}><input type="checkbox" checked={selectedWishIds.includes(wish.id)} onChange={(event) => setSelectedWishIds((current) => event.target.checked ? [...current, wish.id] : current.filter((id) => id !== wish.id))} />{wish.displayName}: {wish.message}</label>)}<button className="room-tool-button" disabled={socialBusy} onClick={saveMemory}>{room.memorySaved ? "Update saved memory" : "Save celebration memory"}</button>{room.memorySaved && <Link className="memory-link" href={`/celebrate/${room.publicId}/memory`}>Open celebration recap <ArrowRight size={13} /></Link>}</div>}</section>}
      <div className="room-share-note"><Sparkles size={15} /><p>Send the link to the people you wish could be around the table. {connectionStatus === "connected" ? "Room changes and guest presence are syncing live." : connectionStatus === "unavailable" ? "Live sync is unavailable; saved changes appear after a refresh." : "Connecting to live room updates…"}</p></div>
    </aside></div>
    <footer className="room-footer"><Link href="/dashboard"><DoorOpen size={14} /> Leave room</Link><span>Distance doesn’t stop celebrations. <i>♡</i></span><span className="room-foot-status">{room.locked ? "Room locked" : "Room is open"}</span></footer>
  </main>;
}
