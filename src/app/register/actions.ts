"use server";

import bcrypt from "bcryptjs";
import { signIn } from "../../../auth";
import { connectToDatabase } from "@/lib/mongodb";
import { registerSchema } from "@/lib/validation/auth";
import { User } from "@/models/User";
import { headers } from "next/headers";
import { consumeRateLimit, requestAddress } from "@/lib/rate-limit";

export type RegisterResult = { error?: string; success?: boolean };

export async function registerUser(_previous: RegisterResult, formData: FormData): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details and try again." };

  try {
    await connectToDatabase();
    const address = requestAddress(await headers());
    if (address !== "unknown" && !(await consumeRateLimit("register-address", address, 5, 60 * 60_000))) return { error: "Too many account attempts from this connection. Try again later." };
    if (!(await consumeRateLimit("register-email", parsed.data.email, 3, 60 * 60_000))) return { error: "Too many account attempts for this email. Try again later." };
    const existing = await User.exists({ email: parsed.data.email });
    if (existing) return { error: "An account with this email already exists. Try signing in." };
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await User.create({ ...parsed.data, passwordHash });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return { error: "An account with this email already exists. Try signing in." };
    }
    return { error: "We couldn’t create your account right now. Please try again." };
  }

  await signIn("credentials", {
    email: parsed.data.email,
    password: parsed.data.password,
    redirectTo: "/dashboard",
  });
  return { success: true };
}
