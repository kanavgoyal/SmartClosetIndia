"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ComponentType } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  LoaderCircle,
  MapPin,
  Shirt,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { completeOnboardingAction } from "@/features/auth/actions";
import {
  commonUseCaseOptions,
  fitPreferenceOptions,
  notificationPreferenceOptions,
  stylePreferenceOptions,
  wardrobeGoalOptions,
} from "@/features/auth/constants";
import { type OnboardingValues, onboardingSchema } from "@/features/auth/schemas";
import { PreferenceGrid } from "@/components/shared/preference-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";

type OnboardingWizardProps = {
  userName?: string | null;
  defaultValues?: Partial<OnboardingValues>;
};

type StepConfig = {
  key: keyof OnboardingValues;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
};

const steps: StepConfig[] = [
  {
    key: "stylePreferences",
    title: "Define your style direction",
    description: "Choose the aesthetics you naturally reach for most often.",
    icon: Sparkles,
  },
  {
    key: "commonUseCases",
    title: "Capture your common use cases",
    description: "This tells the product what your wardrobe actually has to support.",
    icon: Users,
  },
  {
    key: "city",
    title: "Set your city or location",
    description: "Location becomes useful for climate-aware packing and planning later.",
    icon: MapPin,
  },
  {
    key: "wardrobeGoals",
    title: "Choose wardrobe goals",
    description: "Pick what you want Smart Closet AI to optimize first.",
    icon: Target,
  },
  {
    key: "fitPreferences",
    title: "Capture fit preferences",
    description: "Fit context helps future recommendations stay personal rather than generic.",
    icon: Shirt,
  },
  {
    key: "notificationPreferences",
    title: "Tune your notifications",
    description: "Select the nudges you actually want to receive.",
    icon: Bell,
  },
];

export function OnboardingWizard({ userName, defaultValues }: OnboardingWizardProps) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const {
    control,
    register,
    trigger,
    handleSubmit,
    formState: { errors },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      stylePreferences: defaultValues?.stylePreferences ?? [],
      commonUseCases: defaultValues?.commonUseCases ?? [],
      city: defaultValues?.city ?? "",
      wardrobeGoals: defaultValues?.wardrobeGoals ?? [],
      fitPreferences: defaultValues?.fitPreferences ?? [],
      notificationPreferences: defaultValues?.notificationPreferences ?? [],
    },
  });

  const currentStep = steps[stepIndex];
  const CurrentStepIcon = currentStep.icon;
  const progressValue = useMemo(
    () => Math.round(((stepIndex + 1) / steps.length) * 100),
    [stepIndex],
  );

  const goNext = async () => {
    const valid = await trigger(currentStep.key);

    if (!valid) {
      return;
    }

    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  };

  const onSubmit = (values: OnboardingValues) => {
    setFormError(null);

    startTransition(async () => {
      const result = await completeOnboardingAction(values);

      if (!result.success) {
        setFormError(result.message);
        notify.error("Onboarding incomplete", result.message);
        return;
      }

      notify.success("Profile ready", "Your Smart Closet AI account is fully initialized.");
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <Card className="mx-auto max-w-5xl overflow-hidden">
      <CardHeader className="border-b border-border/60 bg-[radial-gradient(circle_at_top_left,_hsl(var(--accent)/0.16),_transparent_32%),radial-gradient(circle_at_top_right,_hsl(var(--primary)/0.18),_transparent_28%)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge>
              Step {stepIndex + 1} of {steps.length}
            </Badge>
            <CardTitle className="mt-4 text-2xl md:text-3xl">
              {userName
                ? `${userName}, let's personalize your closet intelligence.`
                : "Let's personalize your closet intelligence."}
            </CardTitle>
            <CardDescription className="mt-2 max-w-2xl">
              A few focused choices now make daily recommendations, shopping guidance, and packing
              plans feel noticeably more personal from day one.
            </CardDescription>
          </div>
          <div className="max-w-sm min-w-56 flex-1">
            <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.24em] text-muted-foreground">
              <span>Profile completion</span>
              <span>{progressValue}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-secondary/90 shadow-inner">
              <div
                className="h-2.5 rounded-full bg-[linear-gradient(90deg,hsl(var(--primary)),hsl(var(--accent)))] transition-all duration-300"
                style={{ width: `${progressValue}%` }}
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-8 p-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const active = index === stepIndex;
            const complete = index < stepIndex;

            return (
              <div
                key={step.key}
                className={cn(
                  "rounded-[1.35rem] border px-4 py-4 transition-all duration-200",
                  active
                    ? "border-primary/40 bg-primary/10 shadow-sm"
                    : "border-border/70 bg-background/70",
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full",
                      active || complete
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {complete ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{step.title}</p>
                    <p className="text-xs text-muted-foreground">Step {index + 1}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <form noValidate className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="rounded-[1.6rem] border border-border/70 bg-background/70 p-6 shadow-inner md:p-7">
              <div className="mb-5 flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_top,_hsl(var(--accent)/0.22),_transparent_65%),linear-gradient(180deg,_hsl(var(--secondary)),_hsl(var(--secondary)/0.72))] text-secondary-foreground">
                  <CurrentStepIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-2xl font-semibold tracking-[-0.04em]">{currentStep.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {currentStep.description}
                  </p>
              </div>
            </div>

            {currentStep.key === "stylePreferences" ? (
              <Controller
                control={control}
                name="stylePreferences"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={stylePreferenceOptions}
                  />
                )}
              />
            ) : null}

            {currentStep.key === "commonUseCases" ? (
              <Controller
                control={control}
                name="commonUseCases"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={commonUseCaseOptions}
                  />
                )}
              />
            ) : null}

            {currentStep.key === "city" ? (
              <div className="space-y-2">
                <Label htmlFor="city">City or primary location</Label>
                <Input
                  id="city"
                  placeholder="Mumbai, Bengaluru, Delhi, London..."
                  {...register("city")}
                />
              </div>
            ) : null}

            {currentStep.key === "wardrobeGoals" ? (
              <Controller
                control={control}
                name="wardrobeGoals"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={wardrobeGoalOptions}
                  />
                )}
              />
            ) : null}

            {currentStep.key === "fitPreferences" ? (
              <Controller
                control={control}
                name="fitPreferences"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={fitPreferenceOptions}
                  />
                )}
              />
            ) : null}

            {currentStep.key === "notificationPreferences" ? (
              <Controller
                control={control}
                name="notificationPreferences"
                render={({ field }) => (
                  <PreferenceGrid
                    value={field.value}
                    onChange={field.onChange}
                    options={notificationPreferenceOptions}
                  />
                )}
              />
            ) : null}

            {errors[currentStep.key] ? (
              <p className="mt-4 text-sm text-destructive">
                {errors[currentStep.key]?.message as string}
              </p>
            ) : null}
          </div>

          {formError ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {formError}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStepIndex((current) => Math.max(current - 1, 0))}
              disabled={stepIndex === 0 || isPending}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            {stepIndex < steps.length - 1 ? (
              <Button type="button" onClick={goNext}>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" disabled={isPending}>
                {isPending ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                Enter my dashboard
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
