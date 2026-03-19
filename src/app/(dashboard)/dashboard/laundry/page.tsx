import { redirect } from "next/navigation";
import { WashingMachine } from "lucide-react";
import { LaundryDashboard } from "@/components/laundry/laundry-dashboard";
import { getLaundryDashboardData } from "@/features/laundry/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";

export default async function LaundryPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getLaundryDashboardData(user.id);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Laundry</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <WashingMachine className="h-8 w-8 text-primary" />
              Manage laundry and return cycles
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Track active service batches, expected returns, and status-driven wardrobe availability in one place.
            </p>
          </div>
        </div>
      </section>

      <LaundryDashboard batches={data.batches} selectableItems={data.selectableItems} />
    </PageContainer>
  );
}
