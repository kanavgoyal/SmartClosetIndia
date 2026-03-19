import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageContainer } from "@/components/shared/page-container";
import { ClothingItemDetail } from "@/components/wardrobe/clothing-item-detail";
import { getCurrentUser } from "@/lib/auth/session";
import { getClothingItemDetailData } from "@/features/wardrobe/queries";

type ClothingItemDetailPageProps = {
  params: Promise<{
    itemId: string;
  }>;
};

export default async function ClothingItemDetailPage({ params }: ClothingItemDetailPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { itemId } = await params;
  const data = await getClothingItemDetailData(user.id, itemId);

  if (!data.item) {
    notFound();
  }

  return (
    <PageContainer className="space-y-8">
      <section className="space-y-3">
        <Badge>Wardrobe detail</Badge>
      </section>
      <ClothingItemDetail item={data.item} zones={data.zones} laundrySummary={data.laundrySummary} />
    </PageContainer>
  );
}
