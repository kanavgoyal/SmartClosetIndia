import { z } from "zod";
import {
  commonUseCaseOptions,
  fitPreferenceOptions,
  notificationPreferenceOptions,
  stylePreferenceOptions,
  wardrobeGoalOptions,
} from "@/features/auth/constants";
import { citySchema, emailSchema, nameSchema, selectionMessage } from "@/lib/validation";

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const signupSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
      .regex(/[a-z]/, "Password must include at least one lowercase letter.")
      .regex(/\d/, "Password must include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const onboardingSchema = z.object({
  stylePreferences: z.array(z.enum(stylePreferenceOptions)).min(1, selectionMessage),
  commonUseCases: z.array(z.enum(commonUseCaseOptions)).min(1, selectionMessage),
  city: citySchema,
  wardrobeGoals: z.array(z.enum(wardrobeGoalOptions)).min(1, selectionMessage),
  fitPreferences: z.array(z.enum(fitPreferenceOptions)).min(1, selectionMessage),
  notificationPreferences: z
    .array(z.enum(notificationPreferenceOptions))
    .min(1, selectionMessage),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
export type OnboardingValues = z.infer<typeof onboardingSchema>;
