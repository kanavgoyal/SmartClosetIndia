import { z } from "zod";
import {
  fitPreferenceOptions,
  notificationPreferenceOptions,
  stylePreferenceOptions,
} from "@/features/auth/constants";
import { citySchema, emailSchema, nameSchema, selectionMessage } from "@/lib/validation";

export const themePreferenceSchema = z.enum(["SYSTEM", "LIGHT", "DARK"]);
const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time in HH:MM format.");

export const profileSettingsSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  city: citySchema,
  stylePreferences: z.array(z.enum(stylePreferenceOptions)).min(1, selectionMessage),
  fitPreferences: z.array(z.enum(fitPreferenceOptions)).min(1, selectionMessage),
  notificationPreferences: z
    .array(z.enum(notificationPreferenceOptions))
    .min(1, selectionMessage),
  laundryReminderEnabled: z.boolean(),
  tripPackingReminderEnabled: z.boolean(),
  morningRecommendationReminderEnabled: z.boolean(),
  reminderLeadHours: z.coerce.number().int().min(1, "Lead time must be at least 1 hour.").max(168, "Lead time must be 168 hours or less."),
  morningReminderTime: timeOfDaySchema,
  themePreference: themePreferenceSchema,
  isProfilePrivate: z.boolean(),
  aiImageAnalysisConsent: z.boolean(),
});

export type ProfileSettingsValues = z.infer<typeof profileSettingsSchema>;
