import { getProtectedRouteRedirect } from "@/features/auth/guards";

describe("getProtectedRouteRedirect", () => {
  it("sends anonymous dashboard visitors to login", () => {
    expect(getProtectedRouteRedirect(null, "/dashboard")).toBe("/login");
  });

  it("sends authenticated but not onboarded users to onboarding", () => {
    expect(
      getProtectedRouteRedirect({ onboardingCompleted: false }, "/dashboard/settings"),
    ).toBe("/onboarding");
  });

  it("sends onboarded users away from auth pages", () => {
    expect(getProtectedRouteRedirect({ onboardingCompleted: true }, "/signup")).toBe(
      "/dashboard",
    );
  });

  it("allows onboarded users inside the dashboard", () => {
    expect(
      getProtectedRouteRedirect({ onboardingCompleted: true }, "/dashboard/closet"),
    ).toBeNull();
  });
});
