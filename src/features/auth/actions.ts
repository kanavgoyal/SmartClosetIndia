"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { db } from "@/lib/db";
import { requireCurrentUser } from "@/lib/auth/session";
import { onboardingSchema, signupSchema, type OnboardingValues, type SignupValues } from "@/features/auth/schemas";

export async function signUpAction(values: SignupValues): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const { email, name, password } = parsed.data;

  const existingUser = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return errorResult("An account with this email already exists.", {
      email: ["Use a different email or sign in instead."],
    });
  }

  const hashedPassword = await hash(password, 12);

  await db.user.create({
    data: {
      email,
      name,
      hashedPassword,
      onboardingCompleted: false,
      preferences: {
        create: {},
      },
      bodyProfile: {
        create: {
          fitPreferences: [],
        },
      },
    },
  });

  revalidatePath("/login");

  return successResult("Account created successfully.");
}

export async function completeOnboardingAction(
  values: OnboardingValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = onboardingSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please finish each onboarding step.", parsed.error.flatten().fieldErrors);
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      preferences: {
        upsert: {
          create: {
            city: parsed.data.city,
            stylePreferences: parsed.data.stylePreferences,
            commonUseCases: parsed.data.commonUseCases,
            wardrobeGoals: parsed.data.wardrobeGoals,
            notificationPreferences: parsed.data.notificationPreferences,
          },
          update: {
            city: parsed.data.city,
            stylePreferences: parsed.data.stylePreferences,
            commonUseCases: parsed.data.commonUseCases,
            wardrobeGoals: parsed.data.wardrobeGoals,
            notificationPreferences: parsed.data.notificationPreferences,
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
      onboardingCompleted: true,
      onboardingCompletedAt: new Date(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/onboarding");

  return successResult("Onboarding completed.");
}
