"use client";

import { ImageIcon, Sparkles } from "lucide-react";
import type { OutfitWardrobeItem } from "@/features/outfits/types";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type OutfitPreviewProps = {
  items: OutfitWardrobeItem[];
};

export function OutfitPreview({ items }: OutfitPreviewProps) {
  if (!items.length) {
    return (
      <EmptyState
        title="Start building the look"
        description="Select wardrobe items to create a simple visual preview of the outfit."
        icon={Sparkles}
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Outfit preview</CardTitle>
        <CardDescription>Selected pieces appear here in a simple visual stack.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-4 rounded-[1.25rem] border border-border/70 bg-background/70 p-4"
          >
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[1.25rem] bg-secondary/60">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{item.category.replaceAll("_", " ")}</Badge>
                <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge>
              </div>
              <p className="truncate font-medium">{item.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {[item.brand, item.primaryColor].filter(Boolean).join(" / ") || "Wardrobe item"}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
