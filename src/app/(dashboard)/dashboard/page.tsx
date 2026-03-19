import { Sparkles } from "lucide-react";
import { HomeDashboard } from "@/components/dashboard/home-dashboard";
import { PageContainer } from "@/components/shared/page-container";
import { EmptyState } from "@/components/states/empty-state";
import { getHomeDashboardData } from "@/features/dashboard/queries";
import { getCurrentUser } from "@/lib/auth/session";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <PageContainer>
        <EmptyState
          title="Sign in required"
          description="Your home dashboard appears once your account session is active."
          icon={Sparkles}
        />
      </PageContainer>
    );
  }

  const data = await getHomeDashboardData(user.id);

  return (
    <PageContainer className="space-y-6">
      <HomeDashboard data={data} />
    </PageContainer>
  );
}
