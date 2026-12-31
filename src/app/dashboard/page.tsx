import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CakeSlice, CalendarHeart, Clock3, Sparkles, UsersRound } from "lucide-react";
import { auth } from "../../../auth";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Celebration } from "@/models/Celebration";
import { connectToDatabase } from "@/lib/mongodb";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const firstName = session.user.name?.trim().split(/\s+/)[0] ?? "friend";
  let celebrations: { publicId: string; title: string; recipientName: string; occasion: string; scheduledAt?: Date | null; participants: { participantId: string; status: string }[]; status: string }[] = [];
  let databaseAvailable = false;
  try {
    await connectToDatabase();
    celebrations = await Celebration.find({ $or: [{ hostId: session.user.id }, { "participants.participantId": session.user.id }] })
      .sort({ createdAt: -1 }).limit(20)
      .select("publicId title recipientName occasion scheduledAt participants status")
      .lean();
    databaseAvailable = true;
  } catch {
    databaseAvailable = false;
  }

  return <main className="dashboard-page">
    <nav className="dashboard-nav"><Link className="brand" href="/"><span className="brand-mark"><CakeSlice size={18} /></span><span>Cake<span className="brand-light">Together</span></span></Link><div className="dashboard-account"><span className="account-avatar">{firstName.slice(0, 1).toUpperCase()}</span><span>{session.user.name}{session.user.isGuest && <small>Guest session</small>}</span><SignOutButton /></div></nav>
    <div className="dashboard-wrap"><header className="dashboard-welcome"><div><span className="tiny-label">Your celebration space</span><h1>Good to see you, <em>{firstName}.</em></h1><p>Whenever it’s time to gather, your people are just a link away.</p></div><Link className="button button-primary" href="/create">Design a cake <ArrowRight size={16} /></Link></header>
      {session.user.isGuest && <div className="guest-notice"><Sparkles size={17} /><span>You’re visiting as a guest. Guest sessions are temporary and won’t be recoverable after you sign out.</span><Link href="/register">Create an account <ArrowRight size={14} /></Link></div>}
      <section className="dashboard-section"><div className="dashboard-section-heading"><div><span className="tiny-label">Your moments</span><h2>Celebrations</h2></div><span className="empty-count">{celebrations.length} saved</span></div>
        {!databaseAvailable ? <div className="empty-celebrations"><div className="empty-icon"><CalendarHeart size={24} strokeWidth={1.4} /></div><h3>Your celebrations will show up here.</h3><p>Set the MongoDB Atlas connection in your environment to load saved rooms.</p><Link href="/create">Open the cake studio <ArrowRight size={15} /></Link></div> : celebrations.length === 0 ? <div className="empty-celebrations"><div className="empty-icon"><CalendarHeart size={24} strokeWidth={1.4} /></div><h3>Your next favorite memory starts here.</h3><p>Design a cake and invite the people you wish could be around the table.</p><Link href="/create">Open the cake studio <ArrowRight size={15} /></Link></div> : <div className="dashboard-celebrations">{celebrations.map((celebration) => <Link className="dashboard-celebration" href={`/celebrate/${celebration.publicId}`} key={celebration.publicId}><span className="dash-cake-icon"><CakeSlice size={18} /></span><span className="dash-room-copy"><b>{celebration.title}</b><small>{celebration.occasion} · for {celebration.recipientName}</small></span><span className="dash-room-meta"><span><UsersRound size={12} /> {celebration.participants.filter((person) => person.status === "approved").length}</span><span><Clock3 size={12} /> {celebration.scheduledAt ? new Date(celebration.scheduledAt).toLocaleDateString() : "Anytime"}</span></span><ArrowRight size={15} /></Link>)}</div>}
      </section>
    </div>
  </main>;
}
