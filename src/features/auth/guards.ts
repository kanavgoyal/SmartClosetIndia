type GuardUser = {
  onboardingCompleted: boolean;
} | null;

export function getProtectedRouteRedirect(
  user: GuardUser,
  pathname: string,
): string | null {
  if (!user && pathname.startsWith("/dashboard")) {
    return "/login";
  }

  if (user && !user.onboardingCompleted && pathname.startsWith("/dashboard")) {
    return "/onboarding";
  }

  if (user && user.onboardingCompleted && (pathname === "/login" || pathname === "/signup" || pathname === "/onboarding")) {
    return "/dashboard";
  }

  if (user && !user.onboardingCompleted && (pathname === "/login" || pathname === "/signup")) {
    return "/onboarding";
  }

  return null;
}
