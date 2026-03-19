import { db } from "@/lib/db";
import { userSettingsSelect } from "@/features/user/selects";

export async function getProfileSettings(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: userSettingsSelect,
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    city: user.preferences?.city ?? null,
    stylePreferences: user.preferences?.stylePreferences ?? [],
    fitPreferences: user.bodyProfile?.fitPreferences ?? [],
    commonUseCases: user.preferences?.commonUseCases ?? [],
    wardrobeGoals: user.preferences?.wardrobeGoals ?? [],
    notificationPreferences: user.preferences?.notificationPreferences ?? [],
    laundryReminderEnabled: user.preferences?.laundryReminderEnabled ?? true,
    tripPackingReminderEnabled: user.preferences?.tripPackingReminderEnabled ?? true,
    morningRecommendationReminderEnabled:
      user.preferences?.morningRecommendationReminderEnabled ?? false,
    reminderLeadHours: user.preferences?.reminderLeadHours ?? 24,
    morningReminderTime: user.preferences?.morningReminderTime ?? "08:00",
    themePreference: user.preferences?.themePreference ?? "SYSTEM",
    isProfilePrivate: user.preferences?.isProfilePrivate ?? false,
    aiImageAnalysisConsent: user.preferences?.aiImageAnalysisConsent ?? false,
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
