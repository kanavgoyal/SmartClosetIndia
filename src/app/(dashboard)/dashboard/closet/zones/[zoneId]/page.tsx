import { redirect } from "next/navigation";
import { Layers3 } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { ZoneDetail } from "@/components/closet-zones/zone-detail";
import { getCurrentUser } from "@/lib/auth/session";
import { getClosetZoneDetailData } from "@/features/closet-zones/queries";

type ClosetZoneDetailPageProps = {
  params: Promise<{
    zoneId: string;
  }>;
};

export default async function ClosetZoneDetailPage({ params }: ClosetZoneDetailPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { zoneId } = await params;
  const data = await getClosetZoneDetailData(user.id, zoneId);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4">
        <div className="space-y-3">
          <Badge>Closet zones</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Layers3 className="h-8 w-8 text-primary" />
              Zone organization
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Review assigned items, adjust zone metadata, and keep closet placement structured.
            </p>
          </div>
        </div>
      </section>

      <ZoneDetail {...data} />
    </PageContainer>
  );
}
