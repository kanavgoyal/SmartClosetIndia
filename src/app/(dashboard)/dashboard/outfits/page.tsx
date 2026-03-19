import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { OutfitBuilder } from "@/components/outfits/outfit-builder";
import { OutfitList } from "@/components/outfits/outfit-list";
import { getOutfitBuilderData } from "@/features/outfits/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";

type OutfitsPageProps = {
  searchParams?: Promise<{
    edit?: string;
  }>;
};

export default async function OutfitsPage({ searchParams }: OutfitsPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const params = searchParams ? await searchParams : undefined;
  const data = await getOutfitBuilderData(user.id);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Outfits</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Sparkles className="h-8 w-8 text-primary" />
              Build and reuse outfits
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Compose looks from your wardrobe, keep them editable, and favorite the ones worth
              reusing across recommendations and packing.
            </p>
          </div>
        </div>
      </section>

      <OutfitList outfits={data.outfits} />

      <OutfitBuilder
        outfits={data.outfits}
        wardrobeItems={data.wardrobeItems}
        initialEditId={params?.edit ?? null}
        showSavedOutfits={false}
      />
    </PageContainer>
  );
}
