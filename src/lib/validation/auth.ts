import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(48, "Keep your name under 49 characters."),
  email: z.email("Enter a valid email address.").trim().toLowerCase().max(254),
  password: z.string().min(12, "Use at least 12 characters.").max(72, "Keep your password under 73 characters.").refine((value) => new TextEncoder().encode(value).length <= 72, "Password is too long when encoded."),
});

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(1).max(72).refine((value) => new TextEncoder().encode(value).length <= 72),
});

export const guestSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(32, "Keep your name under 33 characters."),
});
