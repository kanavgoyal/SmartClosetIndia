import { PageContainer } from "@/components/shared/page-container";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function DashboardLoadingPage() {
  return (
    <PageContainer className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <CardHeader className="space-y-4">
            <div className="h-6 w-28 animate-pulse rounded-full bg-secondary" />
            <div className="h-10 w-full max-w-2xl animate-pulse rounded-2xl bg-secondary" />
            <div className="h-4 w-full max-w-3xl animate-pulse rounded-full bg-secondary" />
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-[1fr_0.85fr]">
            <div className="h-72 animate-pulse rounded-[1.5rem] border border-border/70 bg-secondary/50" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="h-32 animate-pulse rounded-[1.5rem] border border-border/70 bg-secondary/50" />
              <div className="h-32 animate-pulse rounded-[1.5rem] border border-border/70 bg-secondary/50" />
            </div>
          </CardContent>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <Card className="h-64 animate-pulse bg-secondary/40" />
          <Card className="h-80 animate-pulse bg-secondary/40" />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="h-52 animate-pulse bg-secondary/40" />
        <Card className="h-72 animate-pulse bg-secondary/40" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="h-96 animate-pulse bg-secondary/40" />
        <div className="grid gap-6">
          <Card className="h-64 animate-pulse bg-secondary/40" />
          <Card className="h-56 animate-pulse bg-secondary/40" />
        </div>
      </div>
    </PageContainer>
  );
}
