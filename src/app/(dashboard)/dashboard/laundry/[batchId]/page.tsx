import { notFound, redirect } from "next/navigation";
import { ArrowLeft, WashingMachine } from "lucide-react";
import Link from "next/link";
import { LaundryBatchDetailView } from "@/components/laundry/laundry-batch-detail";
import { getLaundryBatchDetailData } from "@/features/laundry/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type LaundryBatchDetailPageProps = {
  params: Promise<{
    batchId: string;
  }>;
};

export default async function LaundryBatchDetailPage({ params }: LaundryBatchDetailPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { batchId } = await params;
  const data = await getLaundryBatchDetailData(user.id, batchId);

  if (!data.batch) {
    notFound();
  }

  return (
    <PageContainer className="space-y-8">
      <section className="space-y-4">
        <Button asChild type="button" variant="ghost" size="sm">
          <Link href="/dashboard/laundry">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to laundry
          </Link>
        </Button>
        <div className="space-y-3">
          <Badge>Laundry detail</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <WashingMachine className="h-8 w-8 text-primary" />
              Batch lifecycle and return tracking
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Review service progress, delayed return risk, and the wardrobe statuses linked to this batch.
            </p>
          </div>
        </div>
      </section>

      <LaundryBatchDetailView batch={data.batch} />
    </PageContainer>
  );
}
