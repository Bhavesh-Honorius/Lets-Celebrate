import { createHash } from "node:crypto";
import { RateLimit } from "@/models/RateLimit";

export async function consumeRateLimit(scope: string, subject: string, limit: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const start = Math.floor(now / windowMs) * windowMs;
  const digest = createHash("sha256").update(subject).digest("hex").slice(0, 32);
  const id = `${scope}:${digest}:${start}`;
  try {
    const updated = await RateLimit.findOneAndUpdate(
      { _id: id, count: { $lt: limit } },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(start + windowMs * 2) } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
    return Boolean(updated);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return false;
    throw error;
  }
}

export function requestAddress(headers: Headers) {
  const vercelAddress = headers.get("x-real-ip")?.trim();
  if (vercelAddress && vercelAddress.length <= 64) return vercelAddress;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded && forwarded.length <= 64 ? forwarded : "unknown";
}
