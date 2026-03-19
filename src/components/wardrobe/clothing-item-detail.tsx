"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  Heart,
  Layers3,
  PencilLine,
  RotateCcw,
  ShieldAlert,
  Shirt,
  Sparkles,
  Trash2,
  WashingMachine,
} from "lucide-react";
import Link from "next/link";
import { archiveClothingItemAction, deleteClothingItemAction, setClothingItemFavoriteAction } from "@/features/wardrobe/actions";
import {
  getClothingItemStatusLabel,
  isClothingItemAvailableForPacking,
  isClothingItemAvailableForRecommendation,
} from "@/features/wardrobe/status";
import type { ClosetZoneOption, EditableClothingItem, LaundryLinkageSummary } from "@/features/wardrobe/types";
import { notify } from "@/lib/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ClothingItemForm } from "@/components/wardrobe/clothing-item-form";
import { ClothingItemGallery } from "@/components/wardrobe/clothing-item-gallery";

type ClothingItemDetailProps = {
  item: EditableClothingItem;
  zones: ClosetZoneOption[];
  laundrySummary: LaundryLinkageSummary | null;
};

function formatDate(date: Date | null | undefined) {
  if (!date) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatCurrency(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "Not available";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.25rem] border border-border/70 bg-background/80 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-medium">{value}</p>
    </div>
  );
}

export function ClothingItemDetail({ item, zones, laundrySummary }: ClothingItemDetailProps) {
  const router = useRouter();
  const [localItem, setLocalItem] = useState(item);
  const [showEditor, setShowEditor] = useState(false);
  const [confirmingArchive, setConfirmingArchive] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isFavoritePending, startFavoriteTransition] = useTransition();
  const [isArchivePending, startArchiveTransition] = useTransition();
  const [isDeletePending, startDeleteTransition] = useTransition();

  useEffect(() => {
    setLocalItem(item);
  }, [item]);

  const metadata = useMemo(
    () => [
      { label: "Category", value: localItem.category.replaceAll("_", " ") },
      { label: "Subcategory", value: localItem.subcategory || "Not specified" },
      { label: "Brand", value: localItem.brand || "Not specified" },
      { label: "Color", value: localItem.primaryColor || "Not specified" },
      { label: "Pattern", value: localItem.attributes?.pattern || "Not specified" },
      { label: "Fabric", value: localItem.attributes?.material || "Not specified" },
      { label: "Size", value: localItem.sizeLabel || "Not specified" },
      { label: "Fit", value: localItem.fitLabel || "Not specified" },
      { label: "Occasion", value: localItem.occasionTags[0] || "Not specified" },
      { label: "Season", value: localItem.seasonTags[0] || "Not specified" },
      { label: "Status", value: getClothingItemStatusLabel(localItem.status) },
      { label: "Status updated", value: formatDate(localItem.statusUpdatedAt) },
      { label: "Closet zone", value: localItem.zone?.name || "Not assigned" },
      { label: "Purchase date", value: formatDate(localItem.purchaseDate) },
      {
        label: "Purchase price",
        value: formatCurrency(
          localItem.purchasePrice == null ? undefined : Number(localItem.purchasePrice),
        ),
      },
    ],
    [localItem],
  );

  const toggleFavorite = () => {
    const nextFavorite = !localItem.favorite;
    setLocalItem((current) => ({ ...current, favorite: nextFavorite }));

    startFavoriteTransition(async () => {
      const result = await setClothingItemFavoriteAction(localItem.id, nextFavorite);

      if (!result.success) {
        setLocalItem((current) => ({ ...current, favorite: !nextFavorite }));
        notify.error("Favorite update failed", result.message);
        return;
      }

      notify.success("Wardrobe updated", result.message);
      router.refresh();
    });
  };

  const archiveItem = () => {
    startArchiveTransition(async () => {
      const result = await archiveClothingItemAction(localItem.id);

      if (!result.success) {
        notify.error("Item could not be retired", result.message);
        return;
      }

      setLocalItem((current) => ({
        ...current,
        status: "RETIRED",
        statusUpdatedAt: new Date(),
      }));
      setConfirmingArchive(false);
      notify.success("Wardrobe updated", result.message);
      router.refresh();
    });
  };

  const deleteItem = () => {
    startDeleteTransition(async () => {
      const result = await deleteClothingItemAction(localItem.id);

      if (!result.success) {
        notify.error("Item could not be deleted", result.message);
        return;
      }

      notify.success("Wardrobe updated", result.message);
      router.push("/dashboard/closet");
      router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-4">
          <Button asChild type="button" variant="ghost" size="sm">
            <Link href="/dashboard/closet">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to wardrobe
            </Link>
          </Button>
          <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Clothing item</Badge>
                {localItem.favorite ? <Badge variant="outline">Favorite</Badge> : null}
                <Badge variant="outline">{getClothingItemStatusLabel(localItem.status)}</Badge>
                <Badge variant="outline">
                  {isClothingItemAvailableForRecommendation(localItem.status)
                    ? "Recommendation ready"
                    : "Excluded from recommendations"}
                </Badge>
                <Badge variant="outline">
                  {isClothingItemAvailableForPacking(localItem.status) ? "Packable" : "Not packable"}
                </Badge>
              </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{localItem.name}</h1>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                Review imagery, metadata, care information, and lifecycle status for this wardrobe item.
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={toggleFavorite} disabled={isFavoritePending}>
            <Heart className={`mr-2 h-4 w-4 ${localItem.favorite ? "fill-current text-rose-500" : ""}`} />
            {localItem.favorite ? "Favorited" : "Favorite"}
          </Button>
          <Button type="button" onClick={() => setShowEditor((current) => !current)}>
            <PencilLine className="mr-2 h-4 w-4" />
            {showEditor ? "Hide editor" : "Edit item"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shirt className="h-5 w-5 text-primary" />
                Image gallery
              </CardTitle>
              <CardDescription>Primary item imagery and supporting uploads.</CardDescription>
            </CardHeader>
            <CardContent>
              <ClothingItemGallery images={localItem.images} itemName={localItem.name} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Metadata
              </CardTitle>
              <CardDescription>Structured wardrobe details used across recommendations and packing.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {metadata.map((field) => (
                <DetailField key={field.label} label={field.label} value={field.value} />
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
                <CardDescription>Styling context and item-specific notes.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted-foreground">
                  {localItem.notes || "No notes added for this item yet."}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Care notes</CardTitle>
                <CardDescription>Maintenance guidance saved for this item.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted-foreground">
                  {localItem.attributes?.careNotes || "No care notes recorded yet."}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5 text-primary" />
                Wear summary
              </CardTitle>
              <CardDescription>Quick usage context for this piece.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Wear count" value={`${localItem.wearCount} wears logged`} />
              <DetailField label="Last updated" value={formatDate(localItem.updatedAt)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <WashingMachine className="h-5 w-5 text-primary" />
                Laundry linkage
              </CardTitle>
              <CardDescription>Recent laundry activity connected to this item.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {laundrySummary ? (
                <>
                  <DetailField label="Laundry batches" value={`${laundrySummary.totalBatches} linked`} />
                  <DetailField
                    label="Latest batch"
                    value={
                      laundrySummary.latestBatch.name
                        ? `${laundrySummary.latestBatch.name} (${laundrySummary.latestBatch.status})`
                        : laundrySummary.latestBatch.status
                    }
                  />
                  {laundrySummary.activeBatch ? (
                    <DetailField
                      label="Active batch"
                      value={
                        laundrySummary.activeBatch.name
                          ? `${laundrySummary.activeBatch.name} (${laundrySummary.activeBatch.status})`
                          : laundrySummary.activeBatch.status
                      }
                    />
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This item is not currently linked to any laundry batches.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-destructive" />
                Manage item
              </CardTitle>
              <CardDescription>Retire an item safely or remove it permanently from the wardrobe.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="font-medium">Retire item</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Moves the item out of the active wardrobe by setting its status to retired.
                    </p>
                  </div>
                  {confirmingArchive ? (
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" variant="destructive" disabled={isArchivePending} onClick={archiveItem}>
                        <Archive className="mr-2 h-4 w-4" />
                        Confirm retire
                      </Button>
                      <Button type="button" variant="ghost" onClick={() => setConfirmingArchive(false)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => setConfirmingArchive(true)}>
                      <Archive className="mr-2 h-4 w-4" />
                      Retire item
                    </Button>
                  )}
                </div>
              </div>

              <div className="rounded-[1.25rem] border border-destructive/20 bg-destructive/5 p-4">
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="font-medium text-destructive">Delete item</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Permanently removes this item and its uploaded imagery from the wardrobe.
                    </p>
                  </div>
                  {confirmingDelete ? (
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" variant="destructive" disabled={isDeletePending} onClick={deleteItem}>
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
                      Delete item
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {showEditor ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Layers3 className="h-4 w-4" />
            Edit and resave the structured metadata for this wardrobe item.
          </div>
          <ClothingItemForm
            zones={zones}
            item={localItem}
            onSaved={() => {
              setShowEditor(false);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
