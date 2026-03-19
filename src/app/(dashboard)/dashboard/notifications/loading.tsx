import { PageContainer } from "@/components/shared/page-container";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function NotificationsLoadingPage() {
  return (
    <PageContainer className="space-y-6">
      <Card>
        <CardHeader className="space-y-3">
          <div className="h-6 w-36 animate-pulse rounded-full bg-secondary" />
          <div className="h-10 w-80 animate-pulse rounded-2xl bg-secondary" />
          <div className="h-4 w-full max-w-2xl animate-pulse rounded-full bg-secondary" />
        </CardHeader>
      </Card>
      <div className="grid gap-4">
        {[0, 1, 2].map((item) => (
          <Card key={item}>
            <CardContent className="h-36 animate-pulse bg-secondary/40" />
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
