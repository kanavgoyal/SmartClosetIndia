import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { getProtectedRouteRedirect } from "@/features/auth/guards";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth/session";

type LoginPageProps = {
  searchParams: Promise<{
    email?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  const destination = getProtectedRouteRedirect(user, "/login");
  if (destination) redirect(destination);

  const params = await searchParams;

  return (
    <AuthShell
      eyebrow="Returning users"
      title="Sign in to your personal asset intelligence workspace."
      description="Your session persists securely, and protected routes stay locked until authentication succeeds."
    >
      <LoginForm defaultEmail={params.email} />
    </AuthShell>
  );
}
