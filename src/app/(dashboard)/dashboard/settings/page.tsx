import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { ProfileSettingsForm } from "@/components/profile/profile-settings-form";
import {
  fitPreferenceOptions,
  normalizeSelectedOptions,
  notificationPreferenceOptions,
  stylePreferenceOptions,
} from "@/features/auth/constants";
import { SettingsSupportPanel } from "@/components/settings/settings-support-panel";
import {
  getProfileSettings,
} from "@/features/profile/queries";
import { getSettingsSupportingData } from "@/features/settings/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const [profile, supportingData] = await Promise.all([
    getProfileSettings(user.id),
    getSettingsSupportingData(user.id),
  ]);

  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Settings</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Settings className="h-8 w-8 text-primary" />
              Profile and preferences
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Manage the identity, fit, style, location, consent, privacy, and theme settings that
              personalize your Smart Closet AI experience.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.9fr)]">
        <ProfileSettingsForm
          defaultValues={{
            name: profile.name ?? "",
            email: profile.email,
            city: profile.city ?? "",
            stylePreferences: normalizeSelectedOptions(
              profile.stylePreferences,
              stylePreferenceOptions,
            ),
            fitPreferences: normalizeSelectedOptions(
              profile.fitPreferences,
              fitPreferenceOptions,
            ),
            notificationPreferences: normalizeSelectedOptions(
              profile.notificationPreferences,
              notificationPreferenceOptions,
            ),
            laundryReminderEnabled: profile.laundryReminderEnabled,
            tripPackingReminderEnabled: profile.tripPackingReminderEnabled,
            morningRecommendationReminderEnabled: profile.morningRecommendationReminderEnabled,
            reminderLeadHours: profile.reminderLeadHours,
            morningReminderTime: profile.morningReminderTime,
            themePreference: profile.themePreference,
            isProfilePrivate: profile.isProfilePrivate,
            aiImageAnalysisConsent: profile.aiImageAnalysisConsent,
            commonUseCases: profile.commonUseCases,
            wardrobeGoals: profile.wardrobeGoals,
          }}
        />
        <SettingsSupportPanel
          appInfo={supportingData.appInfo}
          dataStats={supportingData.dataStats}
          deletionRequest={supportingData.deletionRequest}
        />
      </div>
    </PageContainer>
  );
}
