import { db } from "@/lib/db";
import { userOnboardingProfileSelect } from "@/features/user/selects";

export async function getOnboardingProfile(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: userOnboardingProfileSelect,
  });

  if (!user) {
    return null;
  }

  return {
    name: user.name,
    city: user.preferences?.city ?? null,
    stylePreferences: user.preferences?.stylePreferences ?? [],
    commonUseCases: user.preferences?.commonUseCases ?? [],
    wardrobeGoals: user.preferences?.wardrobeGoals ?? [],
    fitPreferences: user.bodyProfile?.fitPreferences ?? [],
    notificationPreferences: user.preferences?.notificationPreferences ?? [],
    onboardingCompleted: user.onboardingCompleted,
  };
}
