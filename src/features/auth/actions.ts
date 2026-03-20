"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { db } from "@/lib/db";
import { requireCurrentUser } from "@/lib/auth/session";
import { getDatabaseErrorMessage } from "@/lib/prisma-errors";
import {
  loginSchema,
  onboardingSchema,
  signupSchema,
  type LoginValues,
  type OnboardingValues,
  type SignupValues,
} from "@/features/auth/schemas";

export async function loginAction(values: LoginValues): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });

    return successResult("Login completed.");
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResult("Incorrect email or password.");
    }

    return errorResult("Sign in could not be completed right now.");
  }
}

export async function signUpAction(values: SignupValues): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const { email, name, password } = parsed.data;

  try {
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
  } catch (error) {
    return errorResult(
      getDatabaseErrorMessage(error, "Account could not be created right now. Please try again."),
    );
  }
}

export async function completeOnboardingAction(
  values: OnboardingValues,
): Promise<ActionResult> {
  const parsed = onboardingSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please finish each onboarding step.", parsed.error.flatten().fieldErrors);
  }

  try {
    const user = await requireCurrentUser();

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
  } catch (error) {
    return errorResult(
      getDatabaseErrorMessage(error, "Onboarding could not be completed right now. Please try again."),
    );
  }
}
