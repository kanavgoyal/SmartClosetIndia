import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { getProtectedRouteRedirect } from "@/features/auth/guards";
import { SignupForm } from "@/components/auth/signup-form";
import { getCurrentUser } from "@/lib/auth/session";

export default async function SignupPage() {
  const user = await getCurrentUser();
  const destination = getProtectedRouteRedirect(user, "/signup");
  if (destination) redirect(destination);

  return (
    <AuthShell
      eyebrow="New account"
      title="Create your Smart Closet AI account."
      description="Set up credentials now, then complete a short onboarding flow that initializes recommendations and profile-aware intelligence."
    >
      <SignupForm />
    </AuthShell>
  );
}
