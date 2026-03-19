import { redirect } from "next/navigation";
import { Shirt } from "lucide-react";
import { ZoneManager } from "@/components/closet-zones/zone-manager";
import { ClosetManager } from "@/components/wardrobe/closet-manager";
import { getCurrentUser } from "@/lib/auth/session";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { getClosetPageData } from "@/features/wardrobe/queries";

export default async function ClosetPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getClosetPageData(user.id);

  return (
    <PageContainer className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Wardrobe</Badge>
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight md:text-4xl">
              <Shirt className="h-8 w-8 text-primary" />
              Add and manage clothing items
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Keep item metadata complete and structured so styling, packing, and future recommendations have reliable context.
            </p>
          </div>
        </div>
      </section>

      <ClosetManager zones={data.zones} items={data.items} />
      <ZoneManager zones={data.zones} items={data.items} />
    </PageContainer>
  );
}
