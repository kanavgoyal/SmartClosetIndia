import { PageContainer } from "@/components/shared/page-container";
import { Skeleton } from "@/components/ui/skeleton";

export default function InsightsLoading() {
  return (
    <PageContainer className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-5 w-full max-w-2xl" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <Skeleton className="min-h-[720px] rounded-[1.5rem]" />
        <Skeleton className="min-h-[520px] rounded-[1.5rem]" />
      </div>
    </PageContainer>
  );
}
