import { updateProfileSettingsAction } from "@/features/profile/actions";

const findUnique = vi.fn();
const update = vi.fn();
const requireCurrentUser = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => findUnique(...args),
      update: (...args: unknown[]) => update(...args),
    },
  },
}));

describe("updateProfileSettingsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects duplicate emails owned by another user", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findUnique.mockResolvedValue({ id: "user-2" });

    const result = await updateProfileSettingsAction({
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
      themePreference: "LIGHT",
      isProfilePrivate: false,
      aiImageAnalysisConsent: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors?.email?.[0]).toMatch(/different email/i);
    }
    expect(update).not.toHaveBeenCalled();
  });

  it("updates the current user profile when values are valid", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findUnique.mockResolvedValue({ id: "user-1" });
    update.mockResolvedValue({ id: "user-1" });

    const result = await updateProfileSettingsAction({
      name: "Riya Kapoor",
      email: "riya@example.com",
      city: "Mumbai",
      stylePreferences: ["Minimal", "Classic"],
      fitPreferences: ["Regular fit"],
      notificationPreferences: ["Weekly wardrobe digest", "Packing reminders"],
      laundryReminderEnabled: true,
      tripPackingReminderEnabled: true,
      morningRecommendationReminderEnabled: true,
      reminderLeadHours: 12,
      morningReminderTime: "07:30",
      themePreference: "DARK",
      isProfilePrivate: true,
      aiImageAnalysisConsent: true,
    });

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/settings");
  });
});
