import { z } from "zod";

export const accountDeletionRequestSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((value) => value === "DELETE MY ACCOUNT", {
      message: 'Type "DELETE MY ACCOUNT" to confirm.',
    }),
  reason: z.string().trim().max(400, "Reason is too long.").optional().or(z.literal("")),
});

export type AccountDeletionRequestValues = z.input<typeof accountDeletionRequestSchema>;
