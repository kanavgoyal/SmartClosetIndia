import { PageContainer } from "@/components/shared/page-container";
import { LoadingCard } from "@/components/states/loading-card";

export default function SettingsLoading() {
  return (
    <PageContainer className="space-y-6">
      <LoadingCard />
      <LoadingCard />
    </PageContainer>
  );
}
