"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, CloudSun, RefreshCcw, Sparkles } from "lucide-react";
import { wearRecommendedOutfitAction } from "@/features/recommendations/actions";
import type { MorningQuickPickData } from "@/features/recommendations/types";
import {
  RecommendationItemGrid,
  RecommendationReasonsPanel,
} from "@/components/recommendations/recommendation-primitives";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { notify } from "@/lib/toast";

type MorningQuickPickProps = {
  data: MorningQuickPickData;
};

export function MorningQuickPick({ data }: MorningQuickPickProps) {
  const router = useRouter();
  const [selectedOccasion, setSelectedOccasion] = useState(data.defaultOccasion);
  const [showBackup, setShowBackup] = useState(false);
  const [isWearPending, startWearTransition] = useTransition();

  const currentVariant = useMemo(
    () => data.variants.find((variant) => variant.occasion === selectedOccasion) ?? data.variants[0],
    [data.variants, selectedOccasion],
  );

  if (!currentVariant) {
    return (
      <EmptyState
        title="Quick pick is not ready yet"
        description="Add more wardrobe data to unlock fast daily recommendations."
        icon={Sparkles}
      />
    );
  }

  function handleWear() {
    if (!currentVariant.primaryRecommendation) {
      return;
    }

    const recommendation =
      showBackup && currentVariant.backupRecommendation
        ? currentVariant.backupRecommendation
        : currentVariant.primaryRecommendation;

    startWearTransition(async () => {
      const result = await wearRecommendedOutfitAction({
        recommendation,
      });

      if (!result.success) {
        notify.error("Could not log wear", result.message);
        return;
      }

      notify.success("Wear tracked", result.message);
      router.refresh();
    });
  }

  return (
    <Card className="overflow-hidden border-primary/20">
      <CardHeader className="gap-4 bg-[radial-gradient(circle_at_top_left,_rgba(125,211,252,0.22),_transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,255,255,0.72))]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Morning Quick Pick</Badge>
              {data.context.city ? <Badge variant="outline">{data.context.city}</Badge> : null}
              <Badge variant="outline">{data.context.season}</Badge>
            </div>
            <div>
              <CardTitle className="text-3xl tracking-tight">Choose fast and move on</CardTitle>
              <CardDescription className="mt-2 max-w-2xl">
                A low-friction daily pick built from today&apos;s weather, item availability, and your wardrobe rotation.
              </CardDescription>
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-border/70 bg-background/85 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                <CloudSun className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Weather snapshot</p>
                <p className="mt-1 font-medium">{data.context.weatherSummary}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.variants.map((variant) => (
            <Button
              key={variant.occasion}
              type="button"
              size="sm"
              variant={selectedOccasion === variant.occasion ? "default" : "outline"}
              onClick={() => {
                setSelectedOccasion(variant.occasion);
                setShowBackup(false);
              }}
            >
              {variant.occasion}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {currentVariant.primaryRecommendation ? (
          (() => {
            const recommendation =
              showBackup && currentVariant.backupRecommendation
                ? currentVariant.backupRecommendation
                : currentVariant.primaryRecommendation;

            return (
              <>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{showBackup && currentVariant.backupRecommendation ? "Backup recommendation" : "Primary recommendation"}</Badge>
                      <Badge variant="outline">{recommendation.confidenceScore}% confidence</Badge>
                      <Badge variant="outline">{recommendation.items.length} pieces</Badge>
                    </div>
                    <div>
                      <h3 className="text-2xl font-semibold">{recommendation.name}</h3>
                      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Built for {currentVariant.occasion}. {showBackup && currentVariant.backupRecommendation ? "This is your backup option." : "This is the fastest strong pick for right now."}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentVariant.backupRecommendation ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowBackup((current) => !current)}
                      >
                        <RefreshCcw className="mr-2 h-4 w-4" />
                        {showBackup ? "Show primary" : "Show backup"}
                      </Button>
                    ) : null}
                    <Button type="button" onClick={handleWear} disabled={isWearPending}>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Mark wore this
                    </Button>
                  </div>
                </div>

                {currentVariant.unavailableWarnings.length ? (
                  <div className="rounded-[1.25rem] border border-amber-300/40 bg-amber-500/5 p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-700" />
                      <div className="space-y-2">
                        <p className="font-medium">Availability warnings</p>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {currentVariant.unavailableWarnings.map((warning) => (
                            <li key={warning}>{warning}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : null}

                <RecommendationItemGrid recommendation={recommendation} />
                <RecommendationReasonsPanel title="Quick reasons" reasons={recommendation.reasons} />
              </>
            );
          })()
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-border/70 bg-background/70 p-6">
            <EmptyState
              title={data.lowData ? "Quick pick needs more ready items" : "No quick pick for this occasion"}
              description={
                data.lowData
                  ? "Add a few more available wardrobe pieces across tops, bottoms, and footwear to unlock fast morning decisions."
                  : `Try another occasion or bring more items back into available status for ${currentVariant.occasion.toLowerCase()}.`
              }
              icon={Sparkles}
            />
            {currentVariant.unavailableWarnings.length ? (
              <div className="mt-4 rounded-[1.25rem] border border-amber-300/40 bg-amber-500/5 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-700" />
                  <div className="space-y-2">
                    <p className="font-medium">Availability warnings</p>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {currentVariant.unavailableWarnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
