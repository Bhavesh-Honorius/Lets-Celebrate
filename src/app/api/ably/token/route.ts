import { createHttpClient } from "@ably/pubsub-server";
import { auth } from "../../../../../auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Celebration } from "@/models/Celebration";
import { roomChannelName } from "@/lib/ably/server";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isApprovedRoomMember } from "@/lib/celebration-access.mjs";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return Response.json({ error: "Sign in to connect to this celebration." }, { status: 401, headers: { "Cache-Control": "no-store" } });

  const publicId = new URL(request.url).searchParams.get("roomId") ?? "";
  if (!/^[\w-]{20,40}$/.test(publicId)) return Response.json({ error: "Invalid celebration room." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  const key = process.env.ABLY_API_KEY;
  if (!key) return Response.json({ error: "Realtime service is not configured." }, { status: 503, headers: { "Cache-Control": "no-store" } });

  try {
    await connectToDatabase();
    const room = await Celebration.findOne({ publicId, status: "waiting" }).select("hostId participants");
    if (!room || !isApprovedRoomMember(session.user.id, room.hostId, room.participants)) {
      return Response.json({ error: "You don’t have access to this room’s live channel." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }
    if (!(await consumeRateLimit("ably-token", `${session.user.id}:${publicId}`, 20, 60_000))) {
      return Response.json({ error: "Too many realtime token requests. Please reconnect in a moment." }, { status: 429, headers: { "Cache-Control": "no-store" } });
    }

    const server = createHttpClient({ key });
    const tokenRequest = await server.auth.createTokenRequest({
      clientId: session.user.id,
      capability: { [roomChannelName(publicId)]: ["subscribe", "presence"] },
      ttl: 60 * 60 * 1000,
    });
    return Response.json(tokenRequest, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not authorize the live connection." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
