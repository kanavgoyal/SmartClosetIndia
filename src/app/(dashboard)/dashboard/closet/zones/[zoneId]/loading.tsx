import { PageContainer } from "@/components/shared/page-container";
import { Card, CardContent } from "@/components/ui/card";

export default function ClosetZoneDetailLoading() {
  return (
    <PageContainer className="space-y-6">
      <div className="h-10 w-72 animate-pulse rounded-2xl bg-secondary/60" />
      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardContent className="space-y-4 py-6">
            <div className="h-8 w-48 animate-pulse rounded-2xl bg-secondary/60" />
            <div className="h-40 animate-pulse rounded-[1.5rem] bg-secondary/60" />
            <div className="h-40 animate-pulse rounded-[1.5rem] bg-secondary/60" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-4 py-6">
            <div className="h-8 w-40 animate-pulse rounded-2xl bg-secondary/60" />
            <div className="h-56 animate-pulse rounded-[1.5rem] bg-secondary/60" />
            <div className="h-40 animate-pulse rounded-[1.5rem] bg-secondary/60" />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
