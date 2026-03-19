import { PageContainer } from "@/components/shared/page-container";
import { Skeleton } from "@/components/ui/skeleton";

export default function LaundryLoading() {
  return (
    <PageContainer className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-5 w-full max-w-2xl" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Skeleton className="min-h-[760px] rounded-[1.5rem]" />
        <Skeleton className="min-h-[620px] rounded-[1.5rem]" />
      </div>
    </PageContainer>
  );
}
