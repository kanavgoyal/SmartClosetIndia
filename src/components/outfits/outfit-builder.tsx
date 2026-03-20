"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { Heart, LoaderCircle, Plus, RefreshCw, Shirt, Sparkles, Stars } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import {
  duplicateOutfitAction,
  saveOutfitAction,
  setOutfitFavoriteAction,
} from "@/features/outfits/actions";
import { outfitFormSchema, type OutfitFormValues } from "@/features/outfits/schemas";
import type { OutfitSummary, OutfitWardrobeItem } from "@/features/outfits/types";
import { clothingCategoryOptions, occasionOptions } from "@/features/wardrobe/constants";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { OutfitPreview } from "@/components/outfits/outfit-preview";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type OutfitBuilderProps = {
  outfits: OutfitSummary[];
  wardrobeItems: OutfitWardrobeItem[];
  initialEditId?: string | null;
  showSavedOutfits?: boolean;
};

const emptyValues: OutfitFormValues = {
  name: "",
  occasion: "",
  notes: "",
  itemIds: [],
};

function categoryLabel(category: ClosetCategory) {
  return category.replaceAll("_", " ");
}

function getOccasionValue(occasion: string | null): OutfitFormValues["occasion"] {
  if (occasion && occasionOptions.includes(occasion as (typeof occasionOptions)[number])) {
    return occasion as (typeof occasionOptions)[number];
  }

  return "";
}

export function OutfitBuilder({
  outfits,
  wardrobeItems,
  initialEditId = null,
  showSavedOutfits = true,
}: OutfitBuilderProps) {
  const router = useRouter();
  const [localOutfits, setLocalOutfits] = useState(outfits);
  const [activeOutfitId, setActiveOutfitId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ClosetCategory | "ALL">("ALL");
  const [showUnavailable, setShowUnavailable] = useState(false);
  const [search, setSearch] = useState("");
  const [isSaving, startSaveTransition] = useTransition();
  const [isDuplicating, startDuplicateTransition] = useTransition();
  const [favoriteOutfitId, setFavoriteOutfitId] = useState<string | null>(null);

  const form = useForm<OutfitFormValues>({
    resolver: zodResolver(outfitFormSchema),
    defaultValues: emptyValues,
  });

  const selectedItemIds = form.watch("itemIds");
  const activeOutfit = useMemo(
    () => localOutfits.find((outfit) => outfit.id === activeOutfitId) ?? null,
    [activeOutfitId, localOutfits],
  );

  const wardrobeItemsById = useMemo(
    () => new Map(wardrobeItems.map((item) => [item.id, item])),
    [wardrobeItems],
  );

  const selectedItems = useMemo(
    () =>
      selectedItemIds
        .map((itemId) => wardrobeItemsById.get(itemId))
        .filter((item): item is OutfitWardrobeItem => Boolean(item)),
    [selectedItemIds, wardrobeItemsById],
  );

  const filteredWardrobeItems = useMemo(() => {
    return wardrobeItems.filter((item) => {
      if (!showUnavailable && item.status !== ClothingItemStatus.AVAILABLE) {
        return false;
      }

      if (activeCategory !== "ALL" && item.category !== activeCategory) {
        return false;
      }

      if (!search.trim()) {
        return true;
      }

      const query = search.trim().toLowerCase();
      return [item.name, item.brand, item.primaryColor, item.category]
        .filter(Boolean)
        .some((value) => value!.toString().toLowerCase().includes(query));
    });
  }, [activeCategory, search, showUnavailable, wardrobeItems]);

  useEffect(() => {
    setLocalOutfits(outfits);
  }, [outfits]);

  useEffect(() => {
    if (!initialEditId) {
      return;
    }

    const outfit = outfits.find((entry) => entry.id === initialEditId);

    if (outfit) {
      loadOutfitIntoForm(outfit);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEditId, outfits]);

  function resetBuilder() {
    setActiveOutfitId(null);
    form.reset(emptyValues);
  }

  function loadOutfitIntoForm(outfit: OutfitSummary) {
    setActiveOutfitId(outfit.id);
    setShowUnavailable(
      outfit.items.some(
        (item) => wardrobeItemsById.get(item.clothingItemId)?.status !== ClothingItemStatus.AVAILABLE,
      ),
    );
    form.reset({
      id: outfit.id,
      name: outfit.name,
      occasion: getOccasionValue(outfit.occasion),
      notes: outfit.notes ?? "",
      itemIds: outfit.items.map((item) => item.clothingItemId),
    });
  }

  function toggleItem(itemId: string) {
    const currentValues = form.getValues("itemIds");
    const nextValues = currentValues.includes(itemId)
      ? currentValues.filter((currentId) => currentId !== itemId)
      : [...currentValues, itemId];

    form.setValue("itemIds", nextValues, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  const onSubmit = form.handleSubmit((values) => {
    startSaveTransition(async () => {
      const result = await saveOutfitAction(values);

      if (!result.success) {
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, messages]) => {
            if (!messages?.length) {
              return;
            }

            form.setError(field as keyof OutfitFormValues, {
              type: "server",
              message: messages[0],
            });
          });
        }
        notify.error("Outfit could not be saved", result.message);
        return;
      }

      notify.success("Outfit saved", result.message);
      resetBuilder();
      router.refresh();
    });
  });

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

  const noWardrobeItems = wardrobeItems.length === 0;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                {activeOutfit ? "Edit outfit" : "Create outfit"}
              </CardTitle>
              <CardDescription>
                Build polished looks from your wardrobe, keep notes, and reuse favorites later.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" onClick={resetBuilder}>
              <Plus className="mr-2 h-4 w-4" />
              New outfit
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            <form noValidate className="space-y-6" onSubmit={onSubmit}>
              <input type="hidden" {...form.register("id")} />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="outfit-name">Outfit name</Label>
                  <Input id="outfit-name" placeholder="Airport layers" {...form.register("name")} />
                  {form.formState.errors.name ? (
                    <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="outfit-occasion">Occasion</Label>
                  <NativeSelect id="outfit-occasion" {...form.register("occasion")}>
                    <option value="">Select occasion</option>
                    {occasionOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </NativeSelect>
                  {form.formState.errors.occasion ? (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.occasion.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="outfit-notes">Notes</Label>
                <Textarea
                  id="outfit-notes"
                  rows={4}
                  placeholder="Why this look works, climate notes, or styling reminders."
                  {...form.register("notes")}
                />
                {form.formState.errors.notes ? (
                  <p className="text-sm text-destructive">{form.formState.errors.notes.message}</p>
                ) : null}
              </div>

              <div className="rounded-[1.5rem] border border-border/70 bg-secondary/30 p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">Wardrobe selection</p>
                    <p className="text-sm text-muted-foreground">
                      Available items are shown by default so outfit building stays grounded in what can actually be worn.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={showUnavailable ? "outline" : "secondary"}
                    onClick={() => setShowUnavailable((current) => !current)}
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    {showUnavailable ? "Hide unavailable" : "Include unavailable"}
                  </Button>
                </div>

                <div className="mt-4 space-y-4">
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search wardrobe items"
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={activeCategory === "ALL" ? "default" : "outline"}
                      onClick={() => setActiveCategory("ALL")}
                    >
                      All categories
                    </Button>
                    {clothingCategoryOptions.map((category) => (
                      <Button
                        key={category}
                        type="button"
                        size="sm"
                        variant={activeCategory === category ? "default" : "outline"}
                        onClick={() => setActiveCategory(category)}
                      >
                        {categoryLabel(category)}
                      </Button>
                    ))}
                  </div>

                  {noWardrobeItems ? (
                    <EmptyState
                      title="No wardrobe items yet"
                      description="Add clothing items first, then come back to build outfits from your real closet."
                      icon={Shirt}
                    />
                  ) : filteredWardrobeItems.length ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      {filteredWardrobeItems.map((item) => {
                        const isSelected = selectedItemIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleItem(item.id)}
                            className={cn(
                              "flex items-start gap-4 rounded-[1.35rem] border p-4 text-left transition",
                              isSelected
                                ? "border-primary bg-primary/5 shadow-soft"
                                : "border-border/70 bg-background/80 hover:border-primary/40 hover:bg-secondary/40",
                            )}
                          >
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
                                <Badge variant="outline">{categoryLabel(item.category)}</Badge>
                                <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge>
                                {item.favorite ? <Badge>Favorite</Badge> : null}
                              </div>
                              <p className="truncate font-medium">{item.name}</p>
                              <p className="truncate text-sm text-muted-foreground">
                                {[item.brand, item.primaryColor].filter(Boolean).join(" / ") ||
                                  "Wardrobe item"}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-[1.35rem] border border-dashed border-border/70 bg-background/70 p-6 text-sm text-muted-foreground">
                      No wardrobe items match the current category, status, or search filters.
                    </div>
                  )}
                  {form.formState.errors.itemIds ? (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.itemIds.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {activeOutfit ? "Save outfit changes" : "Create outfit"}
                </Button>
                {activeOutfit ? (
                  <Button type="button" variant="ghost" onClick={resetBuilder}>
                    Cancel editing
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <OutfitPreview items={selectedItems} />
      </div>

      {showSavedOutfits ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stars className="h-5 w-5 text-primary" />
                Saved outfits
              </CardTitle>
              <CardDescription>
                Edit, duplicate, or favorite looks you want to reuse across days, trips, and recommendations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {localOutfits.length ? (
                localOutfits.map((outfit) => (
                  <div
                    key={outfit.id}
                    className={cn(
                      "rounded-[1.35rem] border border-border/70 bg-background/80 p-4",
                      activeOutfitId === outfit.id && "border-primary bg-primary/5",
                    )}
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-2">
                            {outfit.occasion ? <Badge>{outfit.occasion}</Badge> : null}
                            {outfit.isFavorite ? <Badge variant="outline">Favorite</Badge> : null}
                            <Badge variant="outline">{outfit.items.length} items</Badge>
                          </div>
                          <div>
                            <p className="font-semibold">{outfit.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {outfit.notes || "No notes saved for this outfit."}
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
                            onClick={() => loadOutfitIntoForm(outfit)}
                          >
                            Edit outfit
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
                ))
              ) : (
                <EmptyState
                  title="No outfits saved yet"
                  description="Create your first reusable look from the outfit builder on the left."
                  icon={Sparkles}
                />
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
