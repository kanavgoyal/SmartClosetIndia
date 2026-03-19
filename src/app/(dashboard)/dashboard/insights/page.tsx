import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { LookReviewExperience } from "@/components/insights/look-review-experience";
import { getLookReviewData } from "@/features/outfit-review/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";

type InsightsPageProps = {
  searchParams?: Promise<{
    outfitId?: string;
  }>;
};

export default async function InsightsPage({ searchParams }: InsightsPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const params = searchParams ? await searchParams : undefined;
  const data = await getLookReviewData(user.id);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Insights</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Sparkles className="h-8 w-8 text-primary" />
              Does this look good?
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Evaluate outfit combinations with constructive, explainable guidance based on your wardrobe data.
            </p>
          </div>
        </div>
      </section>

      <LookReviewExperience
        wardrobeItems={data.wardrobeItems}
        savedOutfits={data.savedOutfits}
        aiImageAnalysisConsent={data.aiImageAnalysisConsent}
        initialOutfitId={params?.outfitId ?? null}
      />
    </PageContainer>
  );
}
