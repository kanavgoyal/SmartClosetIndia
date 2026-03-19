import { redirect } from "next/navigation";
import { Briefcase } from "lucide-react";
import { TripPlanDetail } from "@/components/packing/trip-plan-detail";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth/session";
import { getTripDetailData } from "@/features/packing/queries";

type TripDetailPageProps = {
  params: Promise<{
    tripId: string;
  }>;
};

export default async function TripDetailPage({ params }: TripDetailPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { tripId } = await params;
  const data = await getTripDetailData(user.id, tripId);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4">
        <div className="space-y-3">
          <Badge>Trip plan</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Briefcase className="h-8 w-8 text-primary" />
              Packing detail
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Review generated packing coverage, missing items, wardrobe conflicts, and manual trip edits.
            </p>
          </div>
        </div>
      </section>

      <TripPlanDetail data={data} />
    </PageContainer>
  );
}
