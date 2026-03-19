import { PageContainer } from "@/components/shared/page-container";
import { LoadingCard } from "@/components/states/loading-card";

export default function ClothingItemDetailLoading() {
  return (
    <PageContainer className="space-y-6">
      <LoadingCard />
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <LoadingCard />
        <LoadingCard />
      </div>
    </PageContainer>
  );
}
