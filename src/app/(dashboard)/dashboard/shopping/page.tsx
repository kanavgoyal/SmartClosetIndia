import { ShoppingBag } from "lucide-react";
import { ShoppingIntelligenceDashboard } from "@/components/shopping/shopping-intelligence-dashboard";
import { PageContainer } from "@/components/shared/page-container";
import { EmptyState } from "@/components/states/empty-state";
import { getShoppingIntelligenceData } from "@/features/shopping-intelligence/queries";
import { getCurrentUser } from "@/lib/auth/session";

export default async function ShoppingPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <PageContainer>
        <EmptyState
          title="Sign in required"
          description="Shopping intelligence is available once your account session is active."
          icon={ShoppingBag}
        />
      </PageContainer>
    );
  }

  const data = await getShoppingIntelligenceData(user.id);

  return (
    <PageContainer>
      <ShoppingIntelligenceDashboard data={data} />
    </PageContainer>
  );
}
