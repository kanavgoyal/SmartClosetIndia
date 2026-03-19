import { loginSchema, onboardingSchema, signupSchema } from "@/features/auth/schemas";

describe("auth schemas", () => {
  it("accepts a valid signup payload", () => {
    const result = signupSchema.safeParse({
      name: "Aarav Mehta",
      email: "aarav@example.com",
      password: "SecurePass1",
      confirmPassword: "SecurePass1",
    });

    expect(result.success).toBe(true);
  });

  it("rejects mismatched signup passwords", () => {
    const result = signupSchema.safeParse({
      name: "Aarav Mehta",
      email: "aarav@example.com",
      password: "SecurePass1",
      confirmPassword: "SecurePass2",
    });

    expect(result.success).toBe(false);
  });

  it("rejects incomplete onboarding payloads", () => {
    const result = onboardingSchema.safeParse({
      stylePreferences: [],
      commonUseCases: ["Travel"],
      city: "",
      wardrobeGoals: ["Pack faster"],
      fitPreferences: ["Regular fit"],
      notificationPreferences: ["Weekly wardrobe digest"],
    });

    expect(result.success).toBe(false);
  });

  it("accepts a complete onboarding payload", () => {
    const result = onboardingSchema.safeParse({
      stylePreferences: ["Minimal", "Smart casual"],
      commonUseCases: ["Office days", "Travel"],
      city: "Bengaluru",
      wardrobeGoals: ["Pack faster", "Improve outfit planning"],
      fitPreferences: ["Regular fit"],
      notificationPreferences: ["Weekly wardrobe digest", "Packing reminders"],
    });

    expect(result.success).toBe(true);
  });

  it("validates login credentials format", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "short",
    });

    expect(result.success).toBe(false);
  });
});
