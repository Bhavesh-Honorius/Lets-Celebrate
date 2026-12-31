import { z } from "zod";

const envSchema = z.object({
  MONGODB_URI: z.string().url().optional().or(z.literal("")),
  AUTH_SECRET: z.string().min(32).optional().or(z.literal("")),
  AUTH_URL: z.string().url().default("http://localhost:3000"),
  ABLY_API_KEY: z.string().optional().or(z.literal("")),
  NEXT_PUBLIC_ABLY_CLIENT_KEY: z.string().optional().or(z.literal("")),
  CLOUDINARY_CLOUD_NAME: z.string().optional().or(z.literal("")),
  CLOUDINARY_API_KEY: z.string().optional().or(z.literal("")),
  CLOUDINARY_API_SECRET: z.string().optional().or(z.literal("")),
});

export function getServerEnv() {
  return envSchema.parse(process.env);
}
