"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Heart, MessageCircleWarning, RefreshCcw, Save, ThumbsDown } from "lucide-react";
import {
  saveRecommendationAsOutfitAction,
  submitRecommendationFeedbackAction,
  wearRecommendedOutfitAction,
} from "@/features/recommendations/actions";
import type { RecommendationDisplay, WearTodayExperienceData } from "@/features/recommendations/types";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  RecommendationItemGrid,
  RecommendationReasonsPanel,
} from "@/components/recommendations/recommendation-primitives";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type WearTodayExperienceProps = {
  data: WearTodayExperienceData;
};

function RecommendationCard({
  title,
  recommendation,
  primary = false,
}: {
  title: string;
  recommendation: RecommendationDisplay;
  primary?: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState<null | "like" | "dislike">(null);
  const [isFeedbackPending, startFeedbackTransition] = useTransition();
  const [isWearPending, startWearTransition] = useTransition();
  const [isSavePending, startSaveTransition] = useTransition();

  function submitFeedback(signal: "like" | "dislike") {
    setLiked(signal);
    startFeedbackTransition(async () => {
      const result = await submitRecommendationFeedbackAction({
        recommendation,
        signal,
      });

      if (!result.success) {
        setLiked(null);
        notify.error("Feedback could not be saved", result.message);
        return;
      }

      notify.success("Feedback saved", result.message);
      router.refresh();
    });
  }

  function wearThis() {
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

  function saveAsOutfit() {
    startSaveTransition(async () => {
      const result = await saveRecommendationAsOutfitAction({
        recommendation,
      });

      if (!result.success) {
        notify.error("Could not save outfit", result.message);
        return;
      }

      notify.success("Outfit saved", result.message);
      router.refresh();
    });
  }

  return (
    <Card className={cn(primary && "border-primary/30 bg-primary/5")}>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{title}</Badge>
          <Badge variant="outline">{recommendation.confidenceScore}% confidence</Badge>
          <Badge variant="outline">{recommendation.source === "saved_outfit" ? "Saved outfit" : "Generated"}</Badge>
        </div>
        <div>
          <CardTitle className="text-2xl">{recommendation.name}</CardTitle>
          <CardDescription className="mt-2">
            Built for {recommendation.occasion}. {recommendation.items.length} pieces are included.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <RecommendationItemGrid recommendation={recommendation} />
        <RecommendationReasonsPanel title="Why this works" reasons={recommendation.reasons} />

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant={liked === "like" ? "default" : "outline"}
            onClick={() => submitFeedback("like")}
            disabled={isFeedbackPending}
          >
            <Heart className={cn("mr-2 h-4 w-4", liked === "like" && "fill-current")} />
            Like
          </Button>
          <Button
            type="button"
            variant={liked === "dislike" ? "destructive" : "outline"}
            onClick={() => submitFeedback("dislike")}
            disabled={isFeedbackPending}
          >
            <ThumbsDown className="mr-2 h-4 w-4" />
            Dislike
          </Button>
          <Button type="button" onClick={wearThis} disabled={isWearPending}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Wore this
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={saveAsOutfit}
            disabled={Boolean(recommendation.sourceOutfitId) || isSavePending}
          >
            <Save className="mr-2 h-4 w-4" />
            {recommendation.sourceOutfitId ? "Already saved" : "Save as outfit"}
          </Button>
          {recommendation.sourceOutfitId ? (
            <Button asChild type="button" variant="outline">
              <Link href={`/dashboard/outfits/${recommendation.sourceOutfitId}`}>Open outfit</Link>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function WearTodayExperience({ data }: WearTodayExperienceProps) {
  const [showAlternatives, setShowAlternatives] = useState(false);

  if (!data.primaryRecommendation) {
    return data.lowData ? (
      <EmptyState
        title="Not enough ready-to-wear data yet"
        description="Add more available wardrobe items across tops, bottoms, and footwear to unlock explainable outfit recommendations."
        icon={MessageCircleWarning}
        actionLabel="Add clothing items"
      />
    ) : (
      <EmptyState
        title="No recommendation could be formed"
        description="The engine could not build a complete look from currently available wardrobe items."
        icon={MessageCircleWarning}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="bg-[radial-gradient(circle_at_top_left,_rgba(203,213,225,0.42),_transparent_50%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(255,255,255,0.68))]">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>What should I wear today?</Badge>
            {data.context.city ? <Badge variant="outline">{data.context.city}</Badge> : null}
            <Badge variant="outline">{data.context.occasion}</Badge>
            <Badge variant="outline">{data.context.season}</Badge>
            <Badge variant="outline">{data.context.weatherSummary}</Badge>
          </div>
          <div className="pt-2">
            <CardTitle className="text-3xl tracking-tight">Today&apos;s best outfit recommendation</CardTitle>
            <CardDescription className="mt-3 max-w-3xl">
              Deterministic wardrobe intelligence based on availability, season, weather context, favorites, wear rotation, and saved outfit compatibility.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>

      <RecommendationCard
        title="Primary recommendation"
        recommendation={data.primaryRecommendation}
        primary
      />

      {data.backupRecommendation ? (
        <div className="space-y-4">
          <div className="flex justify-start">
            <Button type="button" variant="outline" onClick={() => setShowAlternatives((current) => !current)}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              {showAlternatives ? "Hide alternatives" : "See alternatives"}
            </Button>
          </div>

          {showAlternatives ? (
            <RecommendationCard title="Backup recommendation" recommendation={data.backupRecommendation} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
