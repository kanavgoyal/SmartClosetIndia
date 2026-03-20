"use client";

import { Sparkles } from "lucide-react";
import type { RecommendationDisplay } from "@/features/recommendations/types";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import { Badge } from "@/components/ui/badge";

type RecommendationItemGridProps = {
  recommendation: RecommendationDisplay;
};

export function RecommendationItemGrid({ recommendation }: RecommendationItemGridProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {recommendation.items.map((item) => (
        <div
          key={item.id}
          className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-secondary/60">
              {item.imageUrl ? (
                <WardrobeImage
                  src={item.imageUrl}
                  alt={item.name}
                  name={item.name}
                  category={item.category}
                  color={item.primaryColor}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Sparkles className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{item.category.replaceAll("_", " ")}</Badge>
                <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge>
              </div>
              <p className="truncate font-medium">{item.name}</p>
              <p className="truncate text-sm text-muted-foreground">{item.brand || "Wardrobe item"}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

type RecommendationReasonsPanelProps = {
  title: string;
  reasons: string[];
};

export function RecommendationReasonsPanel({
  title,
  reasons,
}: RecommendationReasonsPanelProps) {
  return (
    <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{title}</p>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}
