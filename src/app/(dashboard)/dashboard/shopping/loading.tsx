import { PageContainer } from "@/components/shared/page-container";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function ShoppingLoadingPage() {
  return (
    <PageContainer className="space-y-6">
      <Card>
        <CardHeader className="space-y-3">
          <div className="h-6 w-32 animate-pulse rounded-full bg-secondary" />
          <div className="h-10 w-80 animate-pulse rounded-2xl bg-secondary" />
          <div className="h-4 w-full max-w-2xl animate-pulse rounded-full bg-secondary" />
        </CardHeader>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          {[0, 1, 2].map((index) => (
            <Card key={index}>
              <CardHeader className="space-y-3">
                <div className="h-7 w-48 animate-pulse rounded-2xl bg-secondary" />
                <div className="h-4 w-full max-w-xl animate-pulse rounded-full bg-secondary" />
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                {[0, 1].map((itemIndex) => (
                  <div
                    key={itemIndex}
                    className="h-40 animate-pulse rounded-[1.25rem] border border-border/70 bg-secondary/60"
                  />
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="h-[34rem] animate-pulse bg-secondary/40" />
      </div>
    </PageContainer>
  );
}
