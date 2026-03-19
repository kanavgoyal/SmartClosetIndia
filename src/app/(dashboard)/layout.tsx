import type { PropsWithChildren } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getProtectedRouteRedirect } from "@/features/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";

export default async function DashboardLayout({ children }: PropsWithChildren) {
  const user = await getCurrentUser();
  const destination = getProtectedRouteRedirect(user, "/dashboard");
  if (destination) redirect(destination);

  return <AppShell>{children}</AppShell>;
}
