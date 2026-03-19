import { profileSettingsSchema } from "@/features/profile/schemas";

describe("profileSettingsSchema", () => {
  it("accepts a complete valid settings payload", () => {
    const result = profileSettingsSchema.safeParse({
      name: "Riya Kapoor",
      email: "riya@example.com",
      city: "Mumbai",
      stylePreferences: ["Minimal"],
      fitPreferences: ["Regular fit"],
      notificationPreferences: ["Weekly wardrobe digest"],
      laundryReminderEnabled: true,
      tripPackingReminderEnabled: true,
      morningRecommendationReminderEnabled: false,
      reminderLeadHours: 24,
      morningReminderTime: "08:00",
      themePreference: "DARK",
      isProfilePrivate: true,
      aiImageAnalysisConsent: true,
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing preferences", () => {
    const result = profileSettingsSchema.safeParse({
      name: "Riya Kapoor",
      email: "riya@example.com",
      city: "",
      stylePreferences: [],
      fitPreferences: [],
      notificationPreferences: [],
      laundryReminderEnabled: true,
      tripPackingReminderEnabled: true,
      morningRecommendationReminderEnabled: false,
      reminderLeadHours: 24,
      morningReminderTime: "08:00",
      themePreference: "SYSTEM",
      isProfilePrivate: false,
      aiImageAnalysisConsent: false,
    });

    expect(result.success).toBe(false);
  });
});
