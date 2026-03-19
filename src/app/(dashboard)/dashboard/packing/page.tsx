import { redirect } from "next/navigation";
import { Briefcase } from "lucide-react";
import { PackingDashboard } from "@/components/packing/packing-dashboard";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth/session";
import { getPackingDashboardData } from "@/features/packing/queries";

export default async function PackingPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getPackingDashboardData(user.id);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4">
        <div className="space-y-3">
          <Badge>Packing intelligence</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Briefcase className="h-8 w-8 text-primary" />
              Trip planner and packing
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Use your wardrobe graph to generate a deterministic packing plan, detect gaps, and manage trip-specific edits.
            </p>
          </div>
        </div>
      </section>

      <PackingDashboard trips={data.trips} />
    </PageContainer>
  );
}
