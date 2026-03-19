import { notFound, redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { OutfitDetail } from "@/components/outfits/outfit-detail";
import { getOutfitDetailData } from "@/features/outfits/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";

type OutfitDetailPageProps = {
  params: Promise<{
    outfitId: string;
  }>;
};

export default async function OutfitDetailPage({ params }: OutfitDetailPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { outfitId } = await params;
  const data = await getOutfitDetailData(user.id, outfitId);

  if (!data.outfit) {
    notFound();
  }

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Outfit detail</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Sparkles className="h-8 w-8 text-primary" />
              Outfit detail
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Review composition, item readiness, and wear tracking for this saved outfit.
            </p>
          </div>
        </div>
      </section>

      <OutfitDetail outfit={data.outfit} />
    </PageContainer>
  );
}

