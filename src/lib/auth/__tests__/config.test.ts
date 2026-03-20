import { describe, expect, it, beforeEach, vi } from "vitest";

const findUnique = vi.fn();
const compare = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => findUnique(...args),
    },
  },
}));

vi.mock("bcryptjs", () => ({
  compare: (...args: unknown[]) => compare(...args),
}));

describe("authConfig credentials authorize", () => {
  beforeEach(() => {
    findUnique.mockReset();
    compare.mockReset();
  });

  it("prefers the seeded demo database user over the virtual fallback", async () => {
    findUnique.mockResolvedValue({
      id: "db-demo-user",
      email: "demo@smartcloset.ai",
      name: "Arjun Mehta",
      image: null,
      role: "USER",
      onboardingCompleted: true,
      hashedPassword: "hashed-password",
      preferences: {
        city: "Bengaluru",
        themePreference: "SYSTEM",
        isProfilePrivate: false,
        aiImageAnalysisConsent: true,
      },
    });
    compare.mockResolvedValue(true);

    const { authorizeCredentials } = await import("@/lib/auth/config");
    const authorizedUser = await authorizeCredentials({
      email: "demo@smartcloset.ai",
      password: "ChangeMe123!",
    });

    expect(findUnique).toHaveBeenCalled();
    expect(compare).toHaveBeenCalledWith("ChangeMe123!", "hashed-password");
    expect(authorizedUser).toEqual(
      expect.objectContaining({
        id: "db-demo-user",
        email: "demo@smartcloset.ai",
        name: "Arjun Mehta",
      }),
    );
  });

  it("uses the virtual demo fallback only when the seeded database user is missing", async () => {
    findUnique.mockResolvedValue(null);

    const { authorizeCredentials } = await import("@/lib/auth/config");
    const authorizedUser = await authorizeCredentials({
      email: "demo@smartcloset.ai",
      password: "ChangeMe123!",
    });

    expect(compare).not.toHaveBeenCalled();
    expect(authorizedUser).toEqual(
      expect.objectContaining({
        id: "demo-user",
        email: "demo@smartcloset.ai",
      }),
    );
  });
});
