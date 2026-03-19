"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BellRing, Clock3, LoaderCircle, Lock, Palette, ScanSearch, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  fitPreferenceOptions,
  normalizeSelectedOptions,
  notificationPreferenceOptions,
  stylePreferenceOptions,
} from "@/features/auth/constants";
import { updateProfileSettingsAction } from "@/features/profile/actions";
import { themePreferenceOptions } from "@/features/profile/constants";
import {
  profileSettingsSchema,
  type ProfileSettingsValues,
} from "@/features/profile/schemas";
import { PreferenceGrid } from "@/components/shared/preference-grid";
import { SettingToggleCard } from "@/components/shared/setting-toggle-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mapThemePreferenceToNextTheme } from "@/lib/theme";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";

type ProfileSettingsFormProps = {
  defaultValues: {
    name: string;
    email: string;
    city: string;
    stylePreferences: string[];
    fitPreferences: string[];
    notificationPreferences: string[];
    laundryReminderEnabled: boolean;
    tripPackingReminderEnabled: boolean;
    morningRecommendationReminderEnabled: boolean;
    reminderLeadHours: number;
    morningReminderTime: string;
    themePreference: "SYSTEM" | "LIGHT" | "DARK";
    isProfilePrivate: boolean;
    aiImageAnalysisConsent: boolean;
    commonUseCases: string[];
    wardrobeGoals: string[];
  };
};

export function ProfileSettingsForm({ defaultValues }: ProfileSettingsFormProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const normalizedDefaults = useMemo<ProfileSettingsValues>(
    () => ({
      name: defaultValues.name,
      email: defaultValues.email,
      city: defaultValues.city,
      stylePreferences: normalizeSelectedOptions(
        defaultValues.stylePreferences,
        stylePreferenceOptions,
      ),
      fitPreferences: normalizeSelectedOptions(
        defaultValues.fitPreferences,
        fitPreferenceOptions,
      ),
      notificationPreferences: normalizeSelectedOptions(
        defaultValues.notificationPreferences,
        notificationPreferenceOptions,
      ),
      laundryReminderEnabled: defaultValues.laundryReminderEnabled,
      tripPackingReminderEnabled: defaultValues.tripPackingReminderEnabled,
      morningRecommendationReminderEnabled:
        defaultValues.morningRecommendationReminderEnabled,
      reminderLeadHours: defaultValues.reminderLeadHours,
      morningReminderTime: defaultValues.morningReminderTime,
      themePreference: defaultValues.themePreference,
      isProfilePrivate: defaultValues.isProfilePrivate,
      aiImageAnalysisConsent: defaultValues.aiImageAnalysisConsent,
    }),
    [defaultValues],
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileSettingsValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: normalizedDefaults,
  });

  const selectedTheme = watch("themePreference");

  const onSubmit = (values: ProfileSettingsValues) => {
    setFormMessage(null);
    setFormError(null);

    startTransition(async () => {
      const result = await updateProfileSettingsAction(values);

      if (!result.success) {
        setFormError(result.message);
        Object.entries(result.fieldErrors ?? {}).forEach(([field, messages]) => {
          if (!messages?.length) {
            return;
          }

          setError(field as keyof ProfileSettingsValues, {
            type: "server",
            message: messages[0],
          });
        });
        notify.error("Profile update failed", result.message);
        return;
      }

      setTheme(mapThemePreferenceToNextTheme(values.themePreference));
      setFormMessage(result.message);
      setIsEditing(false);
      reset(values);
      router.refresh();
      notify.success("Preferences saved", "Your profile is up to date.");
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[0.75fr_1.25fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Badge>Profile snapshot</Badge>
            <CardTitle className="mt-3 text-2xl">{defaultValues.name}</CardTitle>
            <CardDescription>{defaultValues.email}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
              <p className="text-muted-foreground">Location</p>
              <p className="mt-2 font-medium">{defaultValues.city}</p>
            </div>
            <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
              <p className="text-muted-foreground">Style profile</p>
              <p className="mt-2 font-medium">{defaultValues.stylePreferences.join(", ")}</p>
            </div>
            <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
              <p className="text-muted-foreground">Fit profile</p>
              <p className="mt-2 font-medium">{defaultValues.fitPreferences.join(", ")}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Onboarding context</CardTitle>
            <CardDescription>
              These are already persisted and continue to shape future recommendations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="text-muted-foreground">Common use cases</p>
              <p className="mt-2 font-medium">
                {defaultValues.commonUseCases.join(", ") || "Not set"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Wardrobe goals</p>
              <p className="mt-2 font-medium">
                {defaultValues.wardrobeGoals.join(", ") || "Not set"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle className="text-2xl">Profile and preferences</CardTitle>
            <CardDescription className="mt-2 max-w-2xl">
              Manage the personal settings that shape recommendations, privacy boundaries, and
              visual experience across the app.
            </CardDescription>
          </div>
          {isEditing ? (
            <div className="flex gap-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  reset();
                  setFormError(null);
                  setFormMessage(null);
                  setIsEditing(false);
                }}
                disabled={isPending}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button type="button" onClick={() => setIsEditing(true)}>
              Edit profile
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-8">
          <form noValidate className="space-y-8" onSubmit={handleSubmit(onSubmit)}>
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                  <UserRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-semibold">Profile</h2>
                  <p className="text-sm text-muted-foreground">
                    Edit your basic identity and city.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" disabled={!isEditing || isPending} {...register("name")} />
                  {errors.name ? (
                    <p className="text-sm text-destructive">{errors.name.message}</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" disabled={!isEditing || isPending} {...register("email")} />
                  {errors.email ? (
                    <p className="text-sm text-destructive">{errors.email.message}</p>
                  ) : null}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" disabled={!isEditing || isPending} {...register("city")} />
                {errors.city ? (
                  <p className="text-sm text-destructive">{errors.city.message}</p>
                ) : null}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-semibold">Style preferences</h2>
              <Controller
                control={control}
                name="stylePreferences"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={stylePreferenceOptions}
                    disabled={!isEditing || isPending}
                    dense
                  />
                )}
              />
              {errors.stylePreferences ? (
                <p className="text-sm text-destructive">{errors.stylePreferences.message}</p>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="font-semibold">Fit preferences</h2>
              <Controller
                control={control}
                name="fitPreferences"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={fitPreferenceOptions}
                    disabled={!isEditing || isPending}
                    dense
                  />
                )}
              />
              {errors.fitPreferences ? (
                <p className="text-sm text-destructive">{errors.fitPreferences.message}</p>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="font-semibold">Notification preferences</h2>
              <Controller
                control={control}
                name="notificationPreferences"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={notificationPreferenceOptions}
                    disabled={!isEditing || isPending}
                    dense
                  />
                )}
              />
              {errors.notificationPreferences ? (
                <p className="text-sm text-destructive">
                  {errors.notificationPreferences.message}
                </p>
              ) : null}
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                  <BellRing className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-semibold">Reminder preferences</h2>
                  <p className="text-sm text-muted-foreground">
                    Control which date-driven reminders appear in the in-app notification center.
                  </p>
                </div>
              </div>
              <Controller
                control={control}
                name="laundryReminderEnabled"
                render={({ field }) => (
                  <SettingToggleCard
                    title="Laundry return reminders"
                    description="Get reminded when active laundry or dry-clean batches are due back or overdue."
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={!isEditing || isPending}
                    icon={BellRing}
                  />
                )}
              />
              <Controller
                control={control}
                name="tripPackingReminderEnabled"
                render={({ field }) => (
                  <SettingToggleCard
                    title="Trip packing reminders"
                    description="Get reminded before active trips when packing should start based on your selected lead time."
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={!isEditing || isPending}
                    icon={Clock3}
                  />
                )}
              />
              <Controller
                control={control}
                name="morningRecommendationReminderEnabled"
                render={({ field }) => (
                  <SettingToggleCard
                    title="Morning recommendation reminders"
                    description="Receive a morning nudge in-app when your daily wear recommendation is ready."
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={!isEditing || isPending}
                    icon={Palette}
                  />
                )}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="reminderLeadHours">Lead time in hours</Label>
                  <Input
                    id="reminderLeadHours"
                    type="number"
                    min={1}
                    max={168}
                    disabled={!isEditing || isPending}
                    {...register("reminderLeadHours", { valueAsNumber: true })}
                  />
                  {errors.reminderLeadHours ? (
                    <p className="text-sm text-destructive">{errors.reminderLeadHours.message}</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="morningReminderTime">Morning reminder time</Label>
                  <Input
                    id="morningReminderTime"
                    type="time"
                    disabled={!isEditing || isPending}
                    {...register("morningReminderTime")}
                  />
                  {errors.morningReminderTime ? (
                    <p className="text-sm text-destructive">{errors.morningReminderTime.message}</p>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-semibold">Theme preference</h2>
                  <p className="text-sm text-muted-foreground">
                    Save a preferred visual mode for your account.
                  </p>
                </div>
              </div>
              <Controller
                control={control}
                name="themePreference"
                render={({ field }) => (
                  <div className="grid gap-3 md:grid-cols-3">
                    {themePreferenceOptions.map((option) => {
                      const active = field.value === option.value;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          disabled={!isEditing || isPending}
                          onClick={() => field.onChange(option.value)}
                          className={cn(
                            "rounded-[1.25rem] border p-4 text-left transition",
                            active
                              ? "border-primary bg-primary/10"
                              : "border-border/70 bg-background/70",
                            isEditing && "hover:border-primary/40 hover:bg-secondary/60",
                            (!isEditing || isPending) && "cursor-not-allowed opacity-70",
                          )}
                        >
                          <p className="font-medium">{option.label}</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {option.description}
                          </p>
                          {active ? <Badge className="mt-3">Selected</Badge> : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              />
              {selectedTheme ? (
                <p className="text-sm text-muted-foreground">
                  Current selection: {selectedTheme.toLowerCase()}
                </p>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="font-semibold">Privacy and consent</h2>
              <Controller
                control={control}
                name="isProfilePrivate"
                render={({ field }) => (
                  <SettingToggleCard
                    title="Private profile"
                    description="Keep your profile settings private by default for future sharing and collaboration surfaces."
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={!isEditing || isPending}
                    icon={Lock}
                  />
                )}
              />
              <Controller
                control={control}
                name="aiImageAnalysisConsent"
                render={({ field }) => (
                  <SettingToggleCard
                    title="AI image-analysis consent"
                    description="Allow future garment and image-processing features to analyze uploaded images for tagging and recommendations."
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={!isEditing || isPending}
                    icon={ScanSearch}
                  />
                )}
              />
            </section>

            {formError ? (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {formError}
              </div>
            ) : null}
            {formMessage ? (
              <div className="rounded-2xl border border-success/20 bg-success/10 px-4 py-3 text-sm text-success">
                {formMessage}
              </div>
            ) : null}

            {isEditing ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {isDirty ? "You have unsaved changes." : "No changes yet."}
                </p>
                <Button type="submit" disabled={isPending}>
                  {isPending ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save changes
                </Button>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
