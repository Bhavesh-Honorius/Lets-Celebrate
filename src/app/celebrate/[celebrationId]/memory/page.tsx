import Link from "next/link";
import { CakeSlice, Home } from "lucide-react";
import { auth } from "../../../../../auth";
import { Celebration } from "@/models/Celebration";
import { connectToDatabase } from "@/lib/mongodb";
import CelebrationMemory from "@/features/celebrations/CelebrationMemory";
import { isApprovedRoomMember } from "@/lib/celebration-access.mjs";

export default async function MemoryPage({ params }: { params: Promise<{ celebrationId: string }> }) {
  const { celebrationId } = await params;
  const session = await auth();
  if (!session?.user || !/^[\w-]{20,40}$/.test(celebrationId)) return <Unavailable message="Sign in or join the celebration to view its saved memory." />;
  try {
    await connectToDatabase();
    const room = await Celebration.findOne({ publicId: celebrationId, memorySavedAt: { $exists: true } }).lean();
    if (!room || !isApprovedRoomMember(session.user.id, room.hostId, room.participants)) return <Unavailable message="This memory isn’t available to your account, or the host hasn’t saved it yet." />;
    const selectedWishes = (room.wishes ?? []).filter((wish) => wish.selected).map((wish) => ({ displayName: wish.displayName, message: wish.message }));
    return <CelebrationMemory
      publicId={room.publicId}
      title={room.title}
      recipientName={room.recipientName}
      hostName={room.hostDisplayName}
      occasion={room.occasion}
      savedAt={room.memorySavedAt!.toISOString()}
      cake={room.cake}
      cut={room.cut}
      participants={room.participants.filter((item) => item.status === "approved").map((item) => ({ displayName: item.displayName, role: item.role }))}
      wishes={selectedWishes}
      reactions={(room.reactions ?? []).map((item) => ({ emoji: item.emoji, displayName: item.displayName }))}
    />;
  } catch {
    return <Unavailable message="The saved celebration memory is temporarily unavailable." />;
  }
}

function Unavailable({ message }: { message: string }) {
  return <main className="room-unavailable"><Link className="brand" href="/"><span className="brand-mark"><CakeSlice size={18} /></span><span>Cake<span className="brand-light">Together</span></span></Link><div><span className="unavailable-icon"><Home size={22} /></span><h1>A little memory is waiting.</h1><p>{message}</p><Link href="/">Return home</Link></div></main>;
}
