"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, Heart, PencilLine, ShieldAlert, Shirt, Sparkles, Trash2 } from "lucide-react";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import {
  deleteOutfitAction,
  markOutfitWornAction,
  setOutfitFavoriteAction,
} from "@/features/outfits/actions";
import type { OutfitSummary } from "@/features/outfits/types";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type OutfitDetailProps = {
  outfit: OutfitSummary;
};

function formatDate(date: Date | null) {
  if (!date) {
    return "Never";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function OutfitDetail({ outfit }: OutfitDetailProps) {
  const router = useRouter();
  const [localOutfit, setLocalOutfit] = useState(outfit);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isFavoritePending, startFavoriteTransition] = useTransition();
  const [isWornPending, startWornTransition] = useTransition();
  const [isDeletePending, startDeleteTransition] = useTransition();

  function toggleFavorite() {
    const nextFavorite = !localOutfit.isFavorite;
    setLocalOutfit((current) => ({ ...current, isFavorite: nextFavorite }));

    startFavoriteTransition(async () => {
      const result = await setOutfitFavoriteAction(localOutfit.id, nextFavorite);

      if (!result.success) {
        setLocalOutfit((current) => ({ ...current, isFavorite: !nextFavorite }));
        notify.error("Favorite update failed", result.message);
        return;
      }

      notify.success("Outfit updated", result.message);
      router.refresh();
    });
  }

  function markWorn() {
    startWornTransition(async () => {
      const result = await markOutfitWornAction(localOutfit.id);

      if (!result.success) {
        notify.error("Wear tracking failed", result.message);
        return;
      }

      setLocalOutfit((current) => ({ ...current, wornAt: new Date() }));
      notify.success("Outfit updated", result.message);
      router.refresh();
    });
  }

  function deleteOutfit() {
    startDeleteTransition(async () => {
      const result = await deleteOutfitAction(localOutfit.id);

      if (!result.success) {
        notify.error("Outfit could not be deleted", result.message);
        return;
      }

      notify.success("Outfit deleted", result.message);
      router.push("/dashboard/outfits");
      router.refresh();
    });
  }

  const unavailableCount = localOutfit.items.filter((item) => item.status !== "AVAILABLE").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {localOutfit.occasion ? <Badge>{localOutfit.occasion}</Badge> : null}
            {localOutfit.isFavorite ? <Badge variant="outline">Favorite</Badge> : null}
            <Badge variant="outline">{localOutfit.items.length} items</Badge>
            {unavailableCount ? (
              <Badge variant="outline">{unavailableCount} unavailable</Badge>
            ) : (
              <Badge variant="outline">Ready to wear</Badge>
            )}
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{localOutfit.name}</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              {localOutfit.notes || "No notes saved for this outfit yet."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={toggleFavorite} disabled={isFavoritePending}>
            <Heart className={cn("mr-2 h-4 w-4", localOutfit.isFavorite && "fill-current text-rose-500")} />
            {localOutfit.isFavorite ? "Favorited" : "Favorite"}
          </Button>
          <Button type="button" onClick={markWorn} disabled={isWornPending}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Mark wore this
          </Button>
          <Button asChild type="button" variant="outline">
            <Link href={`/dashboard/outfits?edit=${localOutfit.id}`}>
              <PencilLine className="mr-2 h-4 w-4" />
              Edit outfit
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Outfit composition
            </CardTitle>
            <CardDescription>Availability and linked wardrobe items for this saved look.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {localOutfit.items.map((item) => (
              <Link
                key={item.id}
                href={`/dashboard/closet/${item.clothingItemId}`}
                className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4 transition hover:border-primary/40 hover:bg-secondary/40"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[1.15rem] bg-secondary/60">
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
                      <Shirt className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">{item.category.replaceAll("_", " ")}</Badge>
                      <Badge variant="outline">{item.role.replaceAll("_", " ")}</Badge>
                      <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge>
                    </div>
                    <p className="truncate font-medium">{item.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {item.brand || "Wardrobe item"}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Wear tracking</CardTitle>
              <CardDescription>Usage signals that feed outfit and wardrobe intelligence.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Last worn</p>
                <p className="mt-2 font-medium">{formatDate(localOutfit.wornAt)}</p>
              </div>
              <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Created</p>
                <p className="mt-2 font-medium">{formatDate(localOutfit.createdAt)}</p>
              </div>
              <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Updated</p>
                <p className="mt-2 font-medium">{formatDate(localOutfit.updatedAt)}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-destructive" />
                Manage outfit
              </CardTitle>
              <CardDescription>Edit it in the builder, or remove it permanently.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[1.25rem] border border-destructive/20 bg-destructive/5 p-4">
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="font-medium text-destructive">Delete outfit</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Permanently removes this saved outfit. Linked clothing items remain in your wardrobe.
                    </p>
                  </div>
                  {confirmingDelete ? (
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" variant="destructive" disabled={isDeletePending} onClick={deleteOutfit}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Confirm delete
                      </Button>
                      <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button type="button" variant="destructive" onClick={() => setConfirmingDelete(true)}>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete outfit
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
