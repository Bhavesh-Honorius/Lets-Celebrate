import Link from "next/link";
import type { Metadata } from "next";
import { CakeSlice, Home } from "lucide-react";
import { auth } from "../../../../auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Celebration } from "@/models/Celebration";
import CelebrationRoom from "@/features/celebrations/CelebrationRoom";
import { defaultCakeConfig } from "@/features/cake-studio/types";
import { canViewCelebration } from "@/lib/celebration-access.mjs";

export async function generateMetadata({ params }: { params: Promise<{ celebrationId: string }> }): Promise<Metadata> {
  const { celebrationId } = await params;
  if (!/^[\w-]{20,40}$/.test(celebrationId)) return { title: "A CakeTogether celebration" };
  try {
    await connectToDatabase();
    const record = await Celebration.findOne({ publicId: celebrationId }).select("title recipientName hostDisplayName privacy hostApproval +passwordHash").lean();
    if (!record || record.privacy === "private" || record.hostApproval || record.passwordHash) return { title: "A private CakeTogether celebration", description: "You’re invited to celebrate together." };
    return {
      title: `${record.title} · CakeTogether`,
      description: `${record.hostDisplayName} invited you to celebrate ${record.recipientName} together. Join the room to share a wish and see the cake.`,
      openGraph: { title: record.title, description: `A virtual celebration for ${record.recipientName}, hosted by ${record.hostDisplayName}.`, type: "website" },
    };
  } catch { return { title: "A CakeTogether celebration", description: "Join a virtual celebration together." }; }
}

export default async function CelebrationRoomPage({ params }: { params: Promise<{ celebrationId: string }> }) {
  const { celebrationId } = await params;
  const session = await auth();
  if (!/^[\w-]{20,40}$/.test(celebrationId)) return <Unavailable message="That celebration link doesn’t look right." />;

  try {
    await connectToDatabase();
    const record = await Celebration.findOne({ publicId: celebrationId }).select("+passwordHash").lean();
    if (!record) return <Unavailable message="We couldn’t find this celebration. The link may have expired." />;
    const isHost = session?.user?.id === record.hostId;
    const ownParticipant = session?.user ? record.participants.find((participant) => participant.participantId === session.user.id) : undefined;
    const isApproved = ownParticipant?.status === "approved";
    const hasPassword = Boolean(record.passwordHash);
    const canSeeRoom = canViewCelebration({ userId: session?.user?.id ?? null, hostId: record.hostId, participants: record.participants, privacy: record.privacy, hostApproval: record.hostApproval, hasPassword });
    const isOpenLink = canSeeRoom && !isHost && !isApproved;
    const room = {
      publicId: record.publicId,
      title: canSeeRoom ? record.title : "Private celebration",
      recipientName: canSeeRoom ? record.recipientName : "someone special",
      occasion: canSeeRoom ? record.occasion : "Private",
      hostId: canSeeRoom ? record.hostId : "private-room-host",
      hostDisplayName: canSeeRoom ? record.hostDisplayName : "The host",
      cuttingMode: record.cuttingMode,
      privacy: record.privacy,
      hasPassword,
      hostApproval: record.hostApproval,
      locked: record.locked,
      surpriseMode: canSeeRoom && record.surpriseMode,
      revealed: canSeeRoom && Boolean(record.revealedAt),
      maxParticipants: record.maxParticipants,
      status: record.status,
      candlesLit: canSeeRoom && (record.candlesLit ?? false),
      candlesExtinguished: canSeeRoom && (record.candlesExtinguished ?? false),
      cut: canSeeRoom && (record.cut ?? false),
      cake: canSeeRoom ? record.cake : defaultCakeConfig,
      participants: isHost || isApproved || isOpenLink ? record.participants.map((participant) => ({ participantId: participant.participantId, displayName: participant.displayName, role: participant.role, status: participant.status })) : ownParticipant ? [{ participantId: ownParticipant.participantId, displayName: ownParticipant.displayName, role: ownParticipant.role, status: ownParticipant.status }] : [],
      scheduledAt: record.scheduledAt?.toISOString() ?? null,
      wishes: canSeeRoom ? (record.wishes ?? []).map((wish) => ({ ...wish, createdAt: wish.createdAt.toISOString() })) : [],
      reactions: canSeeRoom ? (record.reactions ?? []).map((reaction) => ({ ...reaction, createdAt: reaction.createdAt.toISOString() })) : [],
      memorySaved: canSeeRoom && Boolean(record.memorySavedAt),
    };
    const user = session?.user ? { id: session.user.id, name: session.user.name ?? "Guest", isGuest: session.user.isGuest } : null;
    return <CelebrationRoom room={room} user={user} />;
  } catch {
    return <Unavailable message="This celebration room is temporarily unavailable. Check the database connection and try again." />;
  }
}

function Unavailable({ message }: { message: string }) {
  return <main className="room-unavailable"><Link className="brand" href="/"><span className="brand-mark"><CakeSlice size={18} /></span><span>Cake<span className="brand-light">Together</span></span></Link><div><span className="unavailable-icon"><Home size={22} /></span><h1>Let’s get you back to the party.</h1><p>{message}</p><Link href="/">Return home</Link></div></main>;
}
