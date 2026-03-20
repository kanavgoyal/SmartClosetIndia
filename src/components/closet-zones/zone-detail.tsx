"use client";

import { Layers3, LoaderCircle, Shirt, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/states/empty-state";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { deleteClosetZoneAction, saveClosetZoneAction } from "@/features/closet-zones/actions";
import type { ClosetZoneDetailData } from "@/features/closet-zones/queries";
import type { ClosetZoneFormValues } from "@/features/closet-zones/schemas";
import { ZoneEditorForm } from "@/components/closet-zones/zone-editor-form";
import { getClothingItemStatusLabel } from "@/features/wardrobe/status";
import { notify } from "@/lib/toast";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export function ZoneDetail({ zone, items, suggestions }: ClosetZoneDetailData) {
  const router = useRouter();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isSaving, startSaveTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();

  if (!zone) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            title="Closet zone not found"
            description="This zone may have been deleted or does not belong to the current account."
            icon={Layers3}
          />
        </CardContent>
      </Card>
    );
  }

  const currentZone = zone;

  async function handleSave(values: ClosetZoneFormValues) {
    startSaveTransition(async () => {
      const result = await saveClosetZoneAction(values);

      if (!result.success) {
        notify.error("Closet zone could not be updated", result.message);
        return;
      }

      notify.success("Closet updated", result.message);
      router.refresh();
    });
  }

  function handleDelete() {
    startDeleteTransition(async () => {
      const result = await deleteClosetZoneAction({ zoneId: currentZone.id });

      if (!result.success) {
        notify.error("Closet zone could not be deleted", result.message);
        return;
      }

      notify.success("Closet updated", result.message);
      router.push("/dashboard/closet");
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge>Closet zone</Badge>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{zone.name}</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              {currentZone.description || "A dedicated organization zone for wardrobe placement and retrieval."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{currentZone.type.replaceAll("_", " ")}</Badge>
          <Badge variant="outline">{currentZone.itemCount} items</Badge>
          {currentZone.favoriteItemCount ? <Badge variant="outline">{currentZone.favoriteItemCount} favorites</Badge> : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assigned items</CardTitle>
              <CardDescription>
                Items currently stored in this zone. Use item editing to reassign pieces when needed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {items.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {items.map((item) => {
                    const primaryImage = item.images.find((image) => image.isPrimary) ?? item.images[0];

                    return (
                      <Link
                        key={item.id}
                        href={`/dashboard/closet/${item.id}`}
                        className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4 transition hover:border-primary/40 hover:bg-secondary/40"
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-secondary/60">
                            {primaryImage ? (
                              <WardrobeImage
                                src={primaryImage.url}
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
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline">{item.category.replaceAll("_", " ")}</Badge>
                              <Badge variant="outline">{getClothingItemStatusLabel(item.status)}</Badge>
                            </div>
                            <p className="truncate font-semibold">{item.name}</p>
                            <p className="truncate text-sm text-muted-foreground">
                              {[item.subcategory, item.brand, item.primaryColor].filter(Boolean).join(" / ") || "Wardrobe item"}
                            </p>
                            <p className="text-sm text-muted-foreground">{item.wearCount} wears logged</p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No items in this zone yet"
                  description="Assign items from the wardrobe item editor to start using this zone."
                  icon={Shirt}
                  actionLabel="Back to closet"
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Zone insights</CardTitle>
              <CardDescription>Useful context for keeping this zone clean and easy to browse.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div className="rounded-[1.25rem] border border-border/70 bg-background/80 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Dominant category</p>
                <p className="mt-2 font-medium">
                  {currentZone.dominantCategory ? currentZone.dominantCategory.replaceAll("_", " ") : "Not established"}
                </p>
              </div>
              <div className="rounded-[1.25rem] border border-border/70 bg-background/80 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Last updated</p>
                <p className="mt-2 font-medium">{formatDate(currentZone.updatedAt)}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Edit zone</CardTitle>
              <CardDescription>Update the zone name, type, or description without touching item history.</CardDescription>
            </CardHeader>
            <CardContent>
              <ZoneEditorForm
                initialValues={{
                  id: currentZone.id,
                  name: currentZone.name,
                  type: currentZone.type as ClosetZoneFormValues["type"],
                  description: currentZone.description ?? "",
                }}
                submitLabel="Save changes"
                submittingLabel="Saving"
                isSaving={isSaving}
                onSubmit={handleSave}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organization suggestions</CardTitle>
              <CardDescription>Simple guidance based on the current contents of this zone.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {suggestions.length ? (
                suggestions.map((suggestion) => (
                  <div
                    key={suggestion.title}
                    className={`rounded-[1.25rem] border px-4 py-3 ${
                      suggestion.tone === "caution"
                        ? "border-amber-300/40 bg-amber-500/5"
                        : "border-border/70 bg-background/80"
                    }`}
                  >
                    <p className="font-medium">{suggestion.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{suggestion.description}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">This zone looks balanced right now.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle>Delete zone</CardTitle>
              <CardDescription>
                Deletion is only allowed when the zone has no assigned items.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {confirmingDelete ? (
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={handleDelete}
                  >
                    {isDeleting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    Confirm delete
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="destructive" onClick={() => setConfirmingDelete(true)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete zone
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
