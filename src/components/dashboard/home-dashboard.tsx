import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Heart,
  Layers3,
  Shirt,
  ShoppingBag,
  Sparkles,
  WashingMachine,
} from "lucide-react";
import type { HomeDashboardData } from "@/features/dashboard/queries";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type HomeDashboardProps = {
  data: HomeDashboardData;
};

function formatDateRange(startDate: Date | null, endDate: Date | null) {
  if (!startDate || !endDate) {
    return "Dates not set";
  }

  const formatter = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
  });

  return `${formatter.format(startDate)} - ${formatter.format(endDate)}`;
}

function formatLastWorn(value: Date | null) {
  if (!value) {
    return "Not worn yet";
  }

  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
  }).format(value);
}

const quickActions = [
  { label: "Add item", href: "/dashboard/closet", icon: Shirt },
  { label: "Build outfit", href: "/dashboard/outfits", icon: Layers3 },
  { label: "New laundry batch", href: "/dashboard/laundry", icon: WashingMachine },
  { label: "Plan trip", href: "/dashboard/packing", icon: Briefcase },
  { label: "Review shopping", href: "/dashboard/shopping", icon: ShoppingBag },
];

export function HomeDashboard({ data }: HomeDashboardProps) {
  return (
    <div className="space-y-7">
      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className="bg-[radial-gradient(circle_at_top_left,_rgba(244,114,182,0.18),_transparent_38%),radial-gradient(circle_at_top_right,_rgba(56,189,248,0.16),_transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(255,255,255,0.76))] dark:bg-[radial-gradient(circle_at_top_left,_rgba(244,114,182,0.22),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(56,189,248,0.18),_transparent_28%),linear-gradient(180deg,rgba(20,27,34,0.96),rgba(20,27,34,0.82))]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Home dashboard</Badge>
              {data.profile?.city ? <Badge variant="outline">{data.profile.city}</Badge> : null}
              <Badge variant="outline">{data.weatherSummary}</Badge>
            </div>
            <div className="pt-3">
              <CardTitle className="text-3xl tracking-[-0.05em] md:text-4xl xl:text-[2.9rem]">
                {data.profile?.name
                  ? `${data.profile.name}, here is your live wardrobe command center.`
                  : "Your live wardrobe command center."}
              </CardTitle>
              <CardDescription className="mt-3 max-w-3xl text-[15px] md:text-base">
                Start with today&apos;s recommendation, then move into outfit building, laundry,
                shopping guidance, or trip planning without leaving the dashboard.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {data.recommendation ? (
              <div className="grid gap-4 lg:grid-cols-[1fr_0.85fr]">
                <div className="rounded-[1.6rem] border border-border/70 bg-background/80 p-5 shadow-sm md:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>Today&apos;s recommendation</Badge>
                    <Badge variant="outline">{data.recommendation.occasion}</Badge>
                    <Badge variant="outline">
                      {data.recommendation.confidenceScore}% confidence
                    </Badge>
                    <Badge variant="outline">{data.recommendation.sourceLabel}</Badge>
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold tracking-[-0.04em] md:text-[2rem]">
                    {data.recommendation.title}
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {data.recommendation.itemCount} pieces selected for the fastest strong pick today.
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {data.recommendation.reasons.map((reason) => (
                      <li key={reason} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary/70" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button asChild>
                      <Link href="/dashboard">
                        Open recommendation flow
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/dashboard/outfits">Open outfits</Link>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="rounded-[1.5rem] border border-border/70 bg-background/80 p-5 shadow-sm">
                    <p className="eyebrow-label">
                      Backup option
                    </p>
                    <p className="mt-3 text-lg font-semibold tracking-[-0.03em]">
                      {data.recommendation.backupTitle ?? "No backup recommendation yet"}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {data.recommendation.backupTitle
                        ? "A second viable look is already prepared if your first pick changes."
                        : "Add a few more ready items to unlock richer alternative suggestions."}
                    </p>
                  </div>
                  <div className="rounded-[1.5rem] border border-border/70 bg-background/80 p-5 shadow-sm">
                    <p className="eyebrow-label">
                      Weather snapshot
                    </p>
                    <p className="mt-3 text-lg font-semibold tracking-[-0.03em]">{data.weatherSummary}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Used across what-to-wear and packing recommendations.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                title="No recommendation yet"
                description="Add more available wardrobe pieces across core categories to unlock a strong daily recommendation."
                icon={Sparkles}
                actionLabel="Open closet"
              />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader>
              <CardDescription>Wardrobe stats</CardDescription>
              <CardTitle className="text-3xl tracking-[-0.05em]">{data.wardrobeStats.totalItems}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <div className="flex items-center justify-between rounded-[1rem] border border-border/70 bg-background/70 px-4 py-3">
                <span className="text-muted-foreground">Available now</span>
                <span className="font-semibold">{data.wardrobeStats.availableItems}</span>
              </div>
              <div className="flex items-center justify-between rounded-[1rem] border border-border/70 bg-background/70 px-4 py-3">
                <span className="text-muted-foreground">Favorites</span>
                <span className="font-semibold">{data.wardrobeStats.favoriteItems}</span>
              </div>
              <div className="flex items-center justify-between rounded-[1rem] border border-border/70 bg-background/70 px-4 py-3">
                <span className="text-muted-foreground">Closet zones</span>
                <span className="font-semibold">{data.wardrobeStats.zoneCount}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Quick actions</CardDescription>
              <CardTitle className="text-xl tracking-[-0.03em]">Move fast</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button key={action.href} asChild variant="outline" className="justify-between">
                    <Link href={action.href}>
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {action.label}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <WashingMachine className="h-5 w-5 text-primary" />
              <CardTitle className="section-title">Laundry and availability</CardTitle>
            </div>
            <CardDescription>
              Keep recommendation quality high by tracking what is currently out of rotation.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
              <p className="text-sm text-muted-foreground">Active batches</p>
              <p className="mt-3 text-3xl font-semibold">{data.laundry.activeBatchCount}</p>
            </div>
            <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
              <p className="text-sm text-muted-foreground">Delayed batches</p>
              <p className="mt-3 text-3xl font-semibold">{data.laundry.delayedBatchCount}</p>
            </div>
            <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
              <p className="text-sm text-muted-foreground">Items affected</p>
              <p className="mt-3 text-3xl font-semibold">{data.laundry.activeItemCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="section-title">Saved outfits</CardTitle>
              <CardDescription>
                Reuse your strongest looks and keep favorites close.
              </CardDescription>
            </div>
            <Badge variant="outline">
              {data.savedOutfits.totalCount} total / {data.savedOutfits.favoritesCount} favorite
            </Badge>
          </CardHeader>
          <CardContent>
            {data.savedOutfits.items.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {data.savedOutfits.items.map((outfit) => (
                  <Link
                    key={outfit.id}
                    href={`/dashboard/outfits/${outfit.id}`}
                    className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {outfit.isFavorite ? (
                        <Badge>
                          <Heart className="mr-1 h-3 w-3" />
                          Favorite
                        </Badge>
                      ) : null}
                      {outfit.occasion ? <Badge variant="outline">{outfit.occasion}</Badge> : null}
                    </div>
                    <h3 className="mt-4 text-lg font-semibold tracking-[-0.03em]">{outfit.name}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {outfit.itemCount} pieces / last worn {formatLastWorn(outfit.wornAt)}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No saved outfits yet"
                description="Save a few looks from the outfit builder to make repeat dressing and packing faster."
                icon={Layers3}
                actionLabel="Open outfits"
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle className="section-title">Underused items</CardTitle>
            <CardDescription>
              Easy rotation wins based on low wear count.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.underusedItems.length ? (
              <div className="grid gap-4">
                {data.underusedItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/dashboard/closet/${item.id}`}
                    className="flex items-center gap-4 rounded-[1.35rem] border border-border/70 bg-background/80 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-secondary/70">
                      {item.imageUrl ? (
                        <WardrobeImage
                          src={item.imageUrl}
                          alt={item.name}
                          name={item.name}
                          category={item.category}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Shirt className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{item.category.replaceAll("_", " ")}</Badge>
                        <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge>
                      </div>
                      <h3 className="mt-2 truncate font-semibold">{item.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Worn {item.wearCount} time{item.wearCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No underused items flagged"
                description="As wear data accumulates, low-rotation pieces will surface here."
                icon={Shirt}
              />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
              <CardTitle className="section-title">Shopping gap alerts</CardTitle>
                <CardDescription>
                  Purchase guidance driven by real wardrobe gaps, not generic suggestions.
                </CardDescription>
              </div>
              <Badge variant="outline">{data.shopping.gapCount} active gaps</Badge>
            </CardHeader>
            <CardContent>
              {data.shopping.gaps.length ? (
                <div className="grid gap-4 md:grid-cols-3">
                  {data.shopping.gaps.map((gap) => (
                    <div
                      key={gap.title}
                      className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={gap.severity === "high" ? "default" : "outline"}>
                          {gap.severity}
                        </Badge>
                        <Badge variant="outline">{gap.category.replaceAll("_", " ")}</Badge>
                      </div>
                      <h3 className="mt-4 font-semibold tracking-[-0.03em]">{gap.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{gap.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No urgent shopping gaps"
                  description="The current wardrobe covers the core categories needed for strong recommendations."
                  icon={ShoppingBag}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
              <CardTitle className="section-title">Trip and packing entry points</CardTitle>
                <CardDescription>
                  Jump straight into travel planning with your wardrobe and weather context.
                </CardDescription>
              </div>
              <Badge variant="outline">{data.packing.activeTripCount} active trips</Badge>
            </CardHeader>
            <CardContent>
              {data.packing.nextTrip ? (
                <div className="rounded-[1.6rem] border border-border/70 bg-background/80 p-5 shadow-sm md:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>Next trip</Badge>
                    {data.packing.nextTrip.destination ? (
                      <Badge variant="outline">{data.packing.nextTrip.destination}</Badge>
                    ) : null}
                  </div>
                  <h3 className="mt-4 text-xl font-semibold tracking-[-0.03em]">
                    {data.packing.nextTrip.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {formatDateRange(
                      data.packing.nextTrip.startDate,
                      data.packing.nextTrip.endDate,
                    )}{" "}
                    / {data.packing.nextTrip.packedCount} of {data.packing.nextTrip.itemCount} packed
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button asChild>
                      <Link href={`/dashboard/packing/${data.packing.nextTrip.id}`}>
                        Open trip plan
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/dashboard/packing">All trips</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No active trip plan"
                  description="Create a trip to generate a packing list that excludes unavailable or laundry-conflicted items."
                  icon={Briefcase}
                  actionLabel="Open packing"
                />
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
