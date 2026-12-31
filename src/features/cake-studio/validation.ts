import { z } from "zod";

export const cakeConfigSchema = z.object({
  shape: z.enum(["round", "square", "heart"]),
  flavor: z.enum(["vanilla", "chocolate", "strawberry", "red velvet"]),
  layers: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  frostingColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  frostingStyle: z.enum(["smooth", "textured", "drip"]),
  candles: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7)]),
  decorations: z.array(z.enum(["berries", "sprinkles", "flowers"])).max(3),
  recipientName: z.string().max(40),
  message: z.string().max(24),
  theme: z.enum(["warm", "lavender", "celebration"]),
});
