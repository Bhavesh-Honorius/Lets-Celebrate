import { z } from "zod";
import { cakeConfigSchema } from "@/features/cake-studio/validation";

export const createCelebrationSchema = z.object({
  title: z.string().trim().min(2, "Give this celebration a short title.").max(80),
  recipientName: z.string().trim().min(1, "Add the name of the person you’re celebrating.").max(40),
  occasion: z.string().trim().min(2).max(32),
  scheduledAt: z.string().optional().transform((value) => value ? new Date(value) : undefined).refine((value) => !value || !Number.isNaN(value.getTime()), "Choose a valid celebration date."),
  hostDisplayName: z.string().trim().min(2).max(48),
  cuttingMode: z.enum(["host", "collaborative"]),
  privacy: z.enum(["link", "private"]),
  password: z.string().min(4).max(64).optional(),
  hostApproval: z.boolean(),
  surpriseMode: z.boolean(),
  maxParticipants: z.coerce.number().int().min(2).max(50),
  cake: z.string().transform((value, context) => {
    let raw: unknown;
    try { raw = JSON.parse(value); } catch {
      context.addIssue({ code: "custom", message: "Your cake draft could not be read." });
      return z.NEVER;
    }
    const parsed = cakeConfigSchema.safeParse(raw);
    if (!parsed.success) {
      context.addIssue({ code: "custom", message: "Your cake settings are invalid. Please return to the studio and try again." });
      return z.NEVER;
    }
    return parsed.data;
  }),
});

export const joinCelebrationSchema = z.object({
  publicId: z.string().regex(/^[\w-]{20,40}$/),
  password: z.string().max(64).optional(),
  displayName: z.string().trim().min(2).max(48),
});
