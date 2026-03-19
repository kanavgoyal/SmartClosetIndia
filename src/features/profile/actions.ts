"use server";

import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  profileSettingsSchema,
  type ProfileSettingsValues,
} from "@/features/profile/schemas";

export async function updateProfileSettingsAction(
  values: ProfileSettingsValues,
): Promise<ActionResult> {
  const currentUser = await requireCurrentUser();
  const parsed = profileSettingsSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const emailOwner = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });

  if (emailOwner && emailOwner.id !== currentUser.id) {
    return errorResult("That email is already in use.", {
      email: ["Use a different email address."],
    });
  }

  await db.user.update({
    where: { id: currentUser.id },
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      preferences: {
        upsert: {
          create: {
            city: parsed.data.city,
            stylePreferences: parsed.data.stylePreferences,
            notificationPreferences: parsed.data.notificationPreferences,
            laundryReminderEnabled: parsed.data.laundryReminderEnabled,
            tripPackingReminderEnabled: parsed.data.tripPackingReminderEnabled,
            morningRecommendationReminderEnabled:
              parsed.data.morningRecommendationReminderEnabled,
            reminderLeadHours: parsed.data.reminderLeadHours,
            morningReminderTime: parsed.data.morningReminderTime,
            themePreference: parsed.data.themePreference,
            isProfilePrivate: parsed.data.isProfilePrivate,
            aiImageAnalysisConsent: parsed.data.aiImageAnalysisConsent,
          },
          update: {
            city: parsed.data.city,
            stylePreferences: parsed.data.stylePreferences,
            notificationPreferences: parsed.data.notificationPreferences,
            laundryReminderEnabled: parsed.data.laundryReminderEnabled,
            tripPackingReminderEnabled: parsed.data.tripPackingReminderEnabled,
            morningRecommendationReminderEnabled:
              parsed.data.morningRecommendationReminderEnabled,
            reminderLeadHours: parsed.data.reminderLeadHours,
            morningReminderTime: parsed.data.morningReminderTime,
            themePreference: parsed.data.themePreference,
            isProfilePrivate: parsed.data.isProfilePrivate,
            aiImageAnalysisConsent: parsed.data.aiImageAnalysisConsent,
          },
        },
      },
      bodyProfile: {
        upsert: {
          create: {
            fitPreferences: parsed.data.fitPreferences,
          },
          update: {
            fitPreferences: parsed.data.fitPreferences,
          },
        },
      },
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");

  return successResult("Profile and preferences updated.");
}
