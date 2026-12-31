"use server";

import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { headers } from "next/headers";
import { auth } from "../../../../auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Celebration } from "@/models/Celebration";
import { publishRoomEvent } from "@/lib/ably/server";
import { consumeRateLimit, requestAddress } from "@/lib/rate-limit";

export type RoomActionResult = { ok?: boolean; error?: string; status?: "approved" | "pending"; synced?: boolean };

const wishSchema = z.string().trim().min(2, "Write at least two characters.").max(240, "Keep wishes under 240 characters.").refine((value) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value), "That message contains unsupported characters.");
const reactionSchema = z.enum(["❤️", "🎉", "🥳", "🎂", "🎊", "👏"]);
const memoryWishIdsSchema = z.array(z.string().uuid()).max(100);
const roomIdSchema = z.string().regex(/^[\w-]{20,40}$/);
const cakeActionSchema = z.enum(["light", "extinguish", "cut"]);
const joinInputSchema = z.object({ publicId: roomIdSchema, password: z.string().max(64) });
const lockInputSchema = z.object({ publicId: roomIdSchema, locked: z.boolean() });
const moderationInputSchema = z.object({ publicId: roomIdSchema, participantId: z.string().min(3).max(128), approve: z.boolean() });

async function getApprovedRoom(publicId: string, participantId: string) {
  await connectToDatabase();
  return Celebration.findOne({ publicId, status: "waiting", $or: [{ hostId: participantId }, { participants: { $elemMatch: { participantId, status: "approved" } } }] });
}

export async function updateCakePhase(publicId: string, action: "light" | "extinguish" | "cut"): Promise<RoomActionResult> {
  const parsedRoomId = roomIdSchema.safeParse(publicId);
  const parsedAction = cakeActionSchema.safeParse(action);
  if (!parsedRoomId.success || !parsedAction.success) return { error: "That cake action is invalid." };
  publicId = parsedRoomId.data;
  action = parsedAction.data;
  const session = await auth();
  if (!session?.user) return { error: "Sign in again before interacting with the cake." };
  try {
    await connectToDatabase();
    const room = await Celebration.findOne({ publicId, status: "waiting" });
    if (!room) return { error: "This celebration is no longer available." };
    const isHost = room.hostId === session.user.id;
    const approved = room.participants.some((participant) => participant.participantId === session.user.id && participant.status === "approved");
    if (!approved || (!isHost && room.cuttingMode !== "collaborative")) return { error: "Only an approved participant with cutting permission can do that." };

    const filter: Record<string, unknown> = { publicId, status: "waiting" };
    if (isHost) filter.hostId = session.user.id;
    else {
      filter.cuttingMode = "collaborative";
      filter.participants = { $elemMatch: { participantId: session.user.id, status: "approved" } };
    }
    const update: Record<string, unknown> = {};
    if (action === "light") {
      filter.candlesLit = false;
      filter.candlesExtinguished = false;
      filter.cut = false;
      update.candlesLit = true;
    } else if (action === "extinguish") {
      filter.candlesLit = true;
      filter.cut = false;
      update.candlesLit = false;
      update.candlesExtinguished = true;
    } else {
      filter.candlesLit = false;
      filter.candlesExtinguished = true;
      filter.cut = false;
      update.cut = true;
      update.cutAt = new Date();
    }
    const changed = await Celebration.findOneAndUpdate(filter, { $set: update, $inc: { revision: 1 } }, { new: true });
    if (!changed) return { error: "That cake action is out of order or has already happened." };
    const synced = await publishRoomEvent(publicId, `cake.${action}`, session.user.id, changed.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t update the cake. Please try again." }; }
}

export async function joinCelebration(publicId: string, password: string): Promise<RoomActionResult> {
  const input = joinInputSchema.safeParse({ publicId, password });
  if (!input.success) return { error: "That celebration link or password is invalid." };
  publicId = input.data.publicId;
  password = input.data.password;
  const session = await auth();
  if (!session?.user) return { error: "Sign in or enter a guest name to join." };
  if (!/^[\w-]{20,40}$/.test(publicId) || password.length > 64) return { error: "That celebration link or password is invalid." };

  try {
    await connectToDatabase();
    if (!(await consumeRateLimit("room-join", `${session.user.id}:${publicId}`, 8, 5 * 60_000))) return { error: "Too many attempts to join this room. Try again in a few minutes." };
    const address = requestAddress(await headers());
    if (address !== "unknown" && !(await consumeRateLimit("room-join-address", `${address}:${publicId}`, 20, 15 * 60_000))) return { error: "Too many attempts to join this room from this connection. Try again later." };
    const room = await Celebration.findOne({ publicId }).select("+passwordHash");
    if (!room || room.status === "ended") return { error: "This celebration link has expired or is no longer available." };
    const existing = room.participants.find((participant) => participant.participantId === session.user.id);
    if (existing) return { ok: true, status: existing.status };
    if (room.locked) return { error: "The host has locked this celebration for new guests." };
    if (room.passwordHash && !(await bcrypt.compare(password, room.passwordHash))) return { error: "That room password didn’t match." };
    if (room.participants.length >= room.maxParticipants) return { error: "This celebration has reached its guest limit." };

    const status = room.hostApproval || room.privacy === "private" ? "pending" : "approved";
    const changed = await Celebration.findOneAndUpdate(
      { publicId, status: "waiting", locked: false, "participants.participantId": { $ne: session.user.id }, $expr: { $lt: [{ $size: "$participants" }, "$maxParticipants"] } },
      { $push: { participants: { participantId: session.user.id, displayName: session.user.name ?? "Guest", role: "guest", status, joinedAt: new Date() } }, $inc: { revision: 1 } },
      { new: true },
    );
    if (!changed) return { error: "This room changed while you were joining. Refresh and try again." };
    const synced = await publishRoomEvent(publicId, status === "pending" ? "guest.requested" : "guest.joined", session.user.id, changed.revision);
    return { ok: true, status, synced };
  } catch {
    return { error: "We couldn’t join this celebration. Please refresh and try again." };
  }
}

export async function setRoomLocked(publicId: string, locked: boolean): Promise<RoomActionResult> {
  const input = lockInputSchema.safeParse({ publicId, locked });
  if (!input.success) return { error: "That room setting is invalid." };
  publicId = input.data.publicId;
  locked = input.data.locked;
  const session = await auth();
  if (!session?.user) return { error: "Sign in again to manage this room." };
  try {
    await connectToDatabase();
    const changed = await Celebration.findOneAndUpdate({ publicId, hostId: session.user.id, status: "waiting" }, { $set: { locked }, $inc: { revision: 1 } }, { new: true });
    if (!changed) return { error: "Only the host can change this room." };
    const synced = await publishRoomEvent(publicId, locked ? "room.locked" : "room.unlocked", session.user.id, changed.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t update the room. Please try again." }; }
}

export async function approveParticipant(publicId: string, participantId: string, approve: boolean): Promise<RoomActionResult> {
  const input = moderationInputSchema.safeParse({ publicId, participantId, approve });
  if (!input.success) return { error: "That guest request is invalid." };
  publicId = input.data.publicId;
  participantId = input.data.participantId;
  approve = input.data.approve;
  const session = await auth();
  if (!session?.user) return { error: "Sign in again to manage this room." };
  try {
    await connectToDatabase();
    const room = await Celebration.findOne({ publicId, hostId: session.user.id, status: "waiting" });
    if (!room) return { error: "Only the host can manage this room." };
    const changed = approve
      ? await Celebration.updateOne({ publicId, hostId: session.user.id, participants: { $elemMatch: { participantId, role: "guest", status: "pending" } } }, { $set: { "participants.$.status": "approved" }, $inc: { revision: 1 } })
      : await Celebration.updateOne({ publicId, hostId: session.user.id, participants: { $elemMatch: { participantId, role: "guest", status: "pending" } } }, { $pull: { participants: { participantId, role: "guest", status: "pending" } }, $inc: { revision: 1 } });
    if (changed.modifiedCount === 0) return { error: "That guest request has already changed." };
    const roomAfter = await Celebration.findOne({ publicId }).select("revision");
    const synced = await publishRoomEvent(publicId, approve ? "guest.approved" : "guest.declined", session.user.id, roomAfter?.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t update the guest request. Please try again." }; }
}

export async function revealCelebration(publicId: string): Promise<RoomActionResult> {
  const parsedRoomId = roomIdSchema.safeParse(publicId);
  if (!parsedRoomId.success) return { error: "That celebration link is invalid." };
  publicId = parsedRoomId.data;
  const session = await auth();
  if (!session?.user) return { error: "Sign in again to reveal this celebration." };
  try {
    await connectToDatabase();
    const room = await Celebration.findOneAndUpdate({ publicId, hostId: session.user.id, status: "waiting" }, { $set: { revealedAt: new Date() }, $inc: { revision: 1 } }, { new: true });
    if (!room) return { error: "Only the host can reveal this celebration." };
    const synced = await publishRoomEvent(publicId, "cake.revealed", session.user.id, room.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t reveal the celebration. Please try again." }; }
}

export async function createWish(publicId: string, rawMessage: string): Promise<RoomActionResult> {
  const parsedRoomId = roomIdSchema.safeParse(publicId);
  if (!parsedRoomId.success) return { error: "That celebration link is invalid." };
  const session = await auth();
  if (!session?.user) return { error: "Join the room before adding a wish." };
  const parsed = wishSchema.safeParse(rawMessage);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "That wish is not valid." };
  try {
    const room = await getApprovedRoom(parsedRoomId.data, session.user.id);
    if (!room) return { error: "Only approved participants can add wishes." };
    if (!(await consumeRateLimit("wish-minute", `${session.user.id}:${publicId}`, 3, 60_000)) || !(await consumeRateLimit("wish-hour", `${session.user.id}:${publicId}`, 12, 60 * 60_000))) return { error: "You’ve shared several wishes recently. Please try again later." };
    const address = requestAddress(await headers());
    if (address !== "unknown" && !(await consumeRateLimit("wish-address", `${address}:${publicId}`, 20, 5 * 60_000))) return { error: "Too many wishes are coming from this connection. Try again later." };
    const person = room.participants.find((item) => item.participantId === session.user.id);
    const displayName = person?.displayName ?? room.hostDisplayName;
    if (room.wishes.length >= 100) return { error: "This memory wall has reached its limit." };
    const wish = { id: randomUUID(), participantId: session.user.id, displayName, message: parsed.data, createdAt: new Date(), selected: false };
    const changed = await Celebration.findOneAndUpdate({ publicId, status: "waiting", $or: [{ hostId: session.user.id }, { participants: { $elemMatch: { participantId: session.user.id, status: "approved" } } }] }, { $push: { wishes: { $each: [wish], $slice: -100 } }, $inc: { revision: 1 } }, { new: true });
    if (!changed) return { error: "The room changed while sending your wish. Try again." };
    const synced = await publishRoomEvent(publicId, "wish.created", session.user.id, changed.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t add your wish. Please try again." }; }
}

export async function sendReaction(publicId: string, rawEmoji: string): Promise<RoomActionResult> {
  const parsedRoomId = roomIdSchema.safeParse(publicId);
  if (!parsedRoomId.success) return { error: "That celebration link is invalid." };
  const session = await auth();
  if (!session?.user) return { error: "Join the room before sending a reaction." };
  const parsed = reactionSchema.safeParse(rawEmoji);
  if (!parsed.success) return { error: "Choose one of the available reactions." };
  try {
    const room = await getApprovedRoom(parsedRoomId.data, session.user.id);
    if (!room) return { error: "Only approved participants can react." };
    if (!(await consumeRateLimit("reaction-minute", `${session.user.id}:${publicId}`, 20, 60_000))) return { error: "You’re reacting quickly. Take a short pause and try again." };
    const address = requestAddress(await headers());
    if (address !== "unknown" && !(await consumeRateLimit("reaction-address", `${address}:${publicId}`, 100, 60_000))) return { error: "Too many reactions are coming from this connection. Try again later." };
    const person = room.participants.find((item) => item.participantId === session.user.id);
    const displayName = person?.displayName ?? room.hostDisplayName;
    const now = new Date();
    const changed = await Celebration.findOneAndUpdate({
      publicId, status: "waiting", $or: [{ hostId: session.user.id }, { participants: { $elemMatch: { participantId: session.user.id, status: "approved" } } }],
      reactions: { $not: { $elemMatch: { participantId: session.user.id, createdAt: { $gt: new Date(now.getTime() - 900) } } } },
    }, { $push: { reactions: { $each: [{ id: randomUUID(), participantId: session.user.id, displayName, emoji: parsed.data, createdAt: now }], $slice: -80 } }, $inc: { revision: 1 } }, { new: true });
    if (!changed) return { error: "Give your last reaction a moment to land." };
    const synced = await publishRoomEvent(publicId, "reaction.sent", session.user.id, changed.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t send that reaction. Please try again." }; }
}

export async function saveCelebrationMemory(publicId: string, rawWishIds: string[]): Promise<RoomActionResult> {
  const parsedRoomId = roomIdSchema.safeParse(publicId);
  if (!parsedRoomId.success) return { error: "That celebration link is invalid." };
  publicId = parsedRoomId.data;
  const session = await auth();
  if (!session?.user) return { error: "Sign in again to save this memory." };
  const parsed = memoryWishIdsSchema.safeParse(rawWishIds);
  if (!parsed.success) return { error: "That memory selection is invalid." };
  try {
    await connectToDatabase();
    const changed = await Celebration.findOneAndUpdate({ publicId, hostId: session.user.id }, [
      { $set: { wishes: { $map: { input: { $ifNull: ["$wishes", []] }, as: "wish", in: { $mergeObjects: ["$$wish", { selected: { $in: ["$$wish.id", parsed.data] } }] } } }, memorySavedAt: new Date() } },
      { $set: { revision: { $add: [{ $ifNull: ["$revision", 0] }, 1] } } },
    ], { new: true });
    if (!changed) return { error: "Only the host can save this celebration memory." };
    const synced = await publishRoomEvent(publicId, "memory.saved", session.user.id, changed.revision);
    return { ok: true, synced };
  } catch { return { error: "Couldn’t save this memory. Please try again." }; }
}
