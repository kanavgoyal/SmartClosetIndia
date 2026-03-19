import { PageContainer } from "@/components/shared/page-container";
import { Skeleton } from "@/components/ui/skeleton";

export default function LaundryBatchDetailLoading() {
  return (
    <PageContainer className="space-y-8">
      <Skeleton className="h-8 w-32" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-10 w-96" />
        <Skeleton className="h-5 w-full max-w-2xl" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Skeleton className="min-h-[520px] rounded-[1.5rem]" />
        <Skeleton className="min-h-[520px] rounded-[1.5rem]" />
      </div>
    </PageContainer>
  );
}
