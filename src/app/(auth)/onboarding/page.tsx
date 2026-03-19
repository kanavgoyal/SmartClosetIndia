import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/auth/onboarding-wizard";
import { AppLogo } from "@/components/shared/app-logo";
import {
  commonUseCaseOptions,
  fitPreferenceOptions,
  normalizeSelectedOptions,
  notificationPreferenceOptions,
  stylePreferenceOptions,
  wardrobeGoalOptions,
} from "@/features/auth/constants";
import { getProtectedRouteRedirect } from "@/features/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { getOnboardingProfile } from "@/features/auth/queries";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  const destination = getProtectedRouteRedirect(user, "/onboarding");
  if (destination) redirect(destination);
  if (!user) redirect("/login");

  const profile = await getOnboardingProfile(user.id);

  return (
    <div className="min-h-screen">
      <div className="container px-4 py-6 md:px-6">
        <AppLogo />
      </div>
      <div className="container px-4 pb-10 pt-2 md:px-6">
        <OnboardingWizard
          userName={profile?.name ?? user.name}
          defaultValues={{
            city: profile?.city ?? "",
            stylePreferences: normalizeSelectedOptions(
              profile?.stylePreferences,
              stylePreferenceOptions,
            ),
            commonUseCases: normalizeSelectedOptions(
              profile?.commonUseCases,
              commonUseCaseOptions,
            ),
            wardrobeGoals: normalizeSelectedOptions(
              profile?.wardrobeGoals,
              wardrobeGoalOptions,
            ),
            fitPreferences: normalizeSelectedOptions(
              profile?.fitPreferences,
              fitPreferenceOptions,
            ),
            notificationPreferences: normalizeSelectedOptions(
              profile?.notificationPreferences,
              notificationPreferenceOptions,
            ),
          }}
        />
      </div>
    </div>
  );
}
