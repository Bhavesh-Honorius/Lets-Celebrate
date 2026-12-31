"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "../../../../auth";
import { connectToDatabase } from "@/lib/mongodb";
import { createCelebrationSchema } from "@/lib/validation/celebrations";
import { Celebration } from "@/models/Celebration";
import { consumeRateLimit, requestAddress } from "@/lib/rate-limit";

export type CreateCelebrationResult = { error?: string };

export async function createCelebration(_previous: CreateCelebrationResult, formData: FormData): Promise<CreateCelebrationResult> {
  const parsed = createCelebrationSchema.safeParse({
    title: formData.get("title"),
    recipientName: formData.get("recipientName"),
    occasion: formData.get("occasion"),
    scheduledAt: formData.get("scheduledAt") || undefined,
    hostDisplayName: formData.get("hostDisplayName"),
    cuttingMode: formData.get("cuttingMode"),
    privacy: formData.get("privacy"),
    password: String(formData.get("password") ?? "").trim() || undefined,
    hostApproval: formData.get("hostApproval") === "on",
    surpriseMode: formData.get("surpriseMode") === "on",
    maxParticipants: formData.get("maxParticipants"),
    cake: formData.get("cake"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the celebration details and try again." };

  const session = await auth();
  if (!session?.user) return { error: "Your session ended. Sign in or join as a guest, then try again." };

  const publicId = randomBytes(20).toString("base64url");
  try {
    await connectToDatabase();
    if (!(await consumeRateLimit("create-room", session.user.id, 10, 60 * 60_000))) return { error: "You’ve created several celebrations recently. Please try again later." };
    const address = requestAddress(await headers());
    if (address !== "unknown" && !(await consumeRateLimit("create-room-address", address, 20, 60 * 60_000))) return { error: "Too many celebrations have been created from this connection. Try again later." };
    const passwordHash = parsed.data.password ? await bcrypt.hash(parsed.data.password, 12) : undefined;
    await Celebration.create({
      publicId,
      hostId: session.user.id,
      hostDisplayName: parsed.data.hostDisplayName,
      title: parsed.data.title,
      recipientName: parsed.data.recipientName,
      occasion: parsed.data.occasion,
      scheduledAt: parsed.data.scheduledAt,
      cuttingMode: parsed.data.cuttingMode,
      privacy: parsed.data.privacy,
      passwordHash,
      hostApproval: parsed.data.hostApproval,
      locked: false,
      surpriseMode: parsed.data.surpriseMode,
      maxParticipants: parsed.data.maxParticipants,
      status: "waiting",
      cake: parsed.data.cake,
      participants: [{ participantId: session.user.id, displayName: parsed.data.hostDisplayName, role: "host", status: "approved", joinedAt: new Date() }],
    });
  } catch {
    return { error: "We couldn’t save this celebration. Check your database connection and try again." };
  }
  redirect(`/celebrate/${publicId}`);
}
