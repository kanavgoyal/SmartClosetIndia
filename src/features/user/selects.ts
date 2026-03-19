import { Prisma } from "@prisma/client";

export const userSessionSelect = Prisma.validator<Prisma.UserSelect>()({
  id: true,
  email: true,
  name: true,
  image: true,
  role: true,
  onboardingCompleted: true,
  preferences: {
    select: {
      city: true,
      themePreference: true,
      isProfilePrivate: true,
      aiImageAnalysisConsent: true,
      laundryReminderEnabled: true,
      tripPackingReminderEnabled: true,
      morningRecommendationReminderEnabled: true,
      reminderLeadHours: true,
      morningReminderTime: true,
    },
  },
});

export const userAuthSelect = Prisma.validator<Prisma.UserSelect>()({
  ...userSessionSelect,
  hashedPassword: true,
});

export const userOnboardingProfileSelect = Prisma.validator<Prisma.UserSelect>()({
  name: true,
  onboardingCompleted: true,
  preferences: {
    select: {
      city: true,
      stylePreferences: true,
      commonUseCases: true,
      wardrobeGoals: true,
      notificationPreferences: true,
    },
  },
  bodyProfile: {
    select: {
      fitPreferences: true,
    },
  },
});

export const userSettingsSelect = Prisma.validator<Prisma.UserSelect>()({
  id: true,
  name: true,
  email: true,
  onboardingCompleted: true,
  createdAt: true,
  updatedAt: true,
  preferences: {
    select: {
      city: true,
      stylePreferences: true,
      commonUseCases: true,
      wardrobeGoals: true,
      notificationPreferences: true,
      laundryReminderEnabled: true,
      tripPackingReminderEnabled: true,
      morningRecommendationReminderEnabled: true,
      reminderLeadHours: true,
      morningReminderTime: true,
      themePreference: true,
      isProfilePrivate: true,
      aiImageAnalysisConsent: true,
    },
  },
  bodyProfile: {
    select: {
      fitPreferences: true,
      heightCm: true,
      weightKg: true,
      topSize: true,
      bottomSize: true,
      shoeSize: true,
      notes: true,
    },
  },
});
