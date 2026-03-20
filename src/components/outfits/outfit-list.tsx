"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, Search, Shirt, Sparkles, Stars } from "lucide-react";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import { duplicateOutfitAction, setOutfitFavoriteAction } from "@/features/outfits/actions";
import type { OutfitSummary } from "@/features/outfits/types";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type OutfitListProps = {
  outfits: OutfitSummary[];
};

function formatDate(date: Date | null) {
  if (!date) {
    return "Never worn";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function OutfitList({ outfits }: OutfitListProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [localOutfits, setLocalOutfits] = useState(outfits);
  const [favoriteOutfitId, setFavoriteOutfitId] = useState<string | null>(null);
  const [isDuplicating, startDuplicateTransition] = useTransition();

  const filteredOutfits = useMemo(() => {
    return localOutfits.filter((outfit) => {
      if (favoritesOnly && !outfit.isFavorite) {
        return false;
      }

      if (!query.trim()) {
        return true;
      }

      const normalized = query.trim().toLowerCase();
      return [outfit.name, outfit.occasion, outfit.notes]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalized));
    });
  }, [favoritesOnly, localOutfits, query]);

  function toggleFavorite(outfitId: string, nextFavorite: boolean) {
    setFavoriteOutfitId(outfitId);
    setLocalOutfits((current) =>
      current.map((outfit) =>
        outfit.id === outfitId ? { ...outfit, isFavorite: nextFavorite } : outfit,
      ),
    );

    void setOutfitFavoriteAction(outfitId, nextFavorite).then((result) => {
      setFavoriteOutfitId(null);

      if (!result.success) {
        setLocalOutfits((current) =>
          current.map((outfit) =>
            outfit.id === outfitId ? { ...outfit, isFavorite: !nextFavorite } : outfit,
          ),
        );
        notify.error("Favorite update failed", result.message);
        return;
      }

      notify.success("Outfit updated", result.message);
      router.refresh();
    });
  }

  function duplicateOutfit(outfitId: string) {
    startDuplicateTransition(async () => {
      const result = await duplicateOutfitAction(outfitId);

      if (!result.success) {
        notify.error("Outfit could not be duplicated", result.message);
        return;
      }

      notify.success("Outfit duplicated", result.message);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2">
            <Stars className="h-5 w-5 text-primary" />
            Saved outfits
          </CardTitle>
          <CardDescription>
            Browse reusable looks, filter quickly, and jump into details or editing.
          </CardDescription>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-10"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search outfits by name, occasion, or notes"
            />
          </div>
          <Button
            type="button"
            variant={favoritesOnly ? "default" : "outline"}
            onClick={() => setFavoritesOnly((current) => !current)}
          >
            Favorites only
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {localOutfits.length === 0 ? (
          <EmptyState
            title="No outfits saved yet"
            description="Create your first reusable outfit in the builder below."
            icon={Sparkles}
          />
        ) : filteredOutfits.length === 0 ? (
          <div className="rounded-[1.35rem] border border-dashed border-border/70 bg-background/70 p-6 text-sm text-muted-foreground">
            No outfits match the current search or filter.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredOutfits.map((outfit) => {
              const unavailableCount = outfit.items.filter((item) => item.status !== "AVAILABLE").length;

              return (
                <div
                  key={outfit.id}
                  className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4"
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {outfit.occasion ? <Badge>{outfit.occasion}</Badge> : null}
                          {outfit.isFavorite ? <Badge variant="outline">Favorite</Badge> : null}
                          <Badge variant="outline">{outfit.items.length} items</Badge>
                          {unavailableCount ? (
                            <Badge variant="outline">{unavailableCount} unavailable</Badge>
                          ) : (
                            <Badge variant="outline">All items available</Badge>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{outfit.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {outfit.notes || "No notes saved for this outfit."}
                          </p>
                          <p className="mt-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                            Last worn {formatDate(outfit.wornAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => toggleFavorite(outfit.id, !outfit.isFavorite)}
                          disabled={favoriteOutfitId === outfit.id}
                        >
                          <Heart
                            className={cn(
                              "mr-2 h-4 w-4",
                              outfit.isFavorite && "fill-current text-rose-500",
                            )}
                          />
                          {outfit.isFavorite ? "Favorited" : "Favorite"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => duplicateOutfit(outfit.id)}
                          disabled={isDuplicating}
                        >
                          Duplicate
                        </Button>
                        <Button asChild type="button" size="sm">
                          <Link href={`/dashboard/outfits/${outfit.id}`}>View details</Link>
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {outfit.items.slice(0, 4).map((item) => (
                        <div
                          key={item.id}
                          className="flex aspect-square items-center justify-center overflow-hidden rounded-[1rem] bg-secondary/60"
                        >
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
                            <Shirt className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
