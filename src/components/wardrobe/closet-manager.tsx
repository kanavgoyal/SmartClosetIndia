"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Heart, LayoutGrid, List, PencilLine, Plus, Search, Shirt, SlidersHorizontal } from "lucide-react";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import { EmptyState } from "@/components/states/empty-state";
import { ClothingItemForm } from "@/components/wardrobe/clothing-item-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/select";
import {
  clearWardrobeFilters,
  createWardrobeQueryString,
  defaultWardrobeQueryState,
  filterAndSortWardrobeItems,
  getWardrobeFilterOptions,
  parseWardrobeQueryState,
  type WardrobeQueryState,
} from "@/features/wardrobe/list-state";
import { setClothingItemFavoriteAction } from "@/features/wardrobe/actions";
import { clothingCategoryOptions, clothingStatusOptions, occasionOptions, seasonOptions } from "@/features/wardrobe/constants";
import { getClothingItemStatusLabel } from "@/features/wardrobe/status";
import type { ClosetZoneOption, EditableClothingItem } from "@/features/wardrobe/types";
import { notify } from "@/lib/toast";

type ClosetManagerProps = {
  zones: ClosetZoneOption[];
  items: EditableClothingItem[];
};

function WardrobeItemCard({
  item,
  isSelected,
  view,
  onSelect,
  onToggleFavorite,
  isTogglingFavorite,
}: {
  item: EditableClothingItem;
  isSelected: boolean;
  view: "list" | "grid";
  onSelect: () => void;
  onToggleFavorite: () => void;
  isTogglingFavorite: boolean;
}) {
  const primaryImage = item.images.find((image) => image.isPrimary) ?? item.images[0];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={`w-full rounded-[1.5rem] border text-left transition ${
        isSelected
          ? "border-primary bg-primary/10"
          : "border-border/70 bg-background/70 hover:border-primary/40 hover:bg-secondary/50"
      } ${view === "grid" ? "overflow-hidden" : "p-4"}`}
    >
      {view === "grid" ? (
        <>
          <div className="relative aspect-[4/3] overflow-hidden bg-secondary/40">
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
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <Shirt className="h-8 w-8" />
              </div>
            )}
            <button
              type="button"
              aria-label={item.favorite ? "Remove from favorites" : "Add to favorites"}
              className="absolute right-3 top-3 rounded-full bg-background/90 p-2 text-foreground transition hover:bg-background"
              onClick={(event) => {
                event.stopPropagation();
                void onToggleFavorite();
              }}
              disabled={isTogglingFavorite}
            >
              <Heart className={`h-4 w-4 ${item.favorite ? "fill-current text-rose-500" : ""}`} />
            </button>
          </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[item.category, item.subcategory, item.brand].filter(Boolean).join(" / ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{getClothingItemStatusLabel(item.status)}</Badge>
                    <Button asChild type="button" size="sm" variant="ghost">
                      <Link
                        href={`/dashboard/closet/${item.id}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <ArrowUpRight className="mr-1 h-4 w-4" />
                        Details
                      </Link>
                    </Button>
                  </div>
                </div>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {item.primaryColor ? <span>{item.primaryColor}</span> : null}
              {item.zone?.name ? <span>{item.zone.name}</span> : null}
              <span>{item.wearCount} wears</span>
            </div>
          </div>
        </>
      ) : (
        <div className="flex items-start gap-4">
          <div className="relative h-24 w-24 flex-none overflow-hidden rounded-[1.25rem] bg-secondary/40">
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
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <Shirt className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[item.category, item.subcategory, item.brand].filter(Boolean).join(" / ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{getClothingItemStatusLabel(item.status)}</Badge>
                <Button asChild type="button" size="sm" variant="ghost">
                  <Link
                    href={`/dashboard/closet/${item.id}`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ArrowUpRight className="mr-1 h-4 w-4" />
                    Details
                  </Link>
                </Button>
                <button
                  type="button"
                  aria-label={item.favorite ? "Remove from favorites" : "Add to favorites"}
                  className="rounded-full p-2 text-foreground transition hover:bg-secondary"
                  onClick={(event) => {
                    event.stopPropagation();
                    void onToggleFavorite();
                  }}
                  disabled={isTogglingFavorite}
                >
                  <Heart className={`h-4 w-4 ${item.favorite ? "fill-current text-rose-500" : ""}`} />
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
              {item.primaryColor ? <span>{item.primaryColor}</span> : null}
              {item.sizeLabel ? <span>{item.sizeLabel}</span> : null}
              {item.fitLabel ? <span>{item.fitLabel}</span> : null}
              {item.zone?.name ? <span>{item.zone.name}</span> : null}
              <span>{item.wearCount} wears</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function buildQueryPatch(current: WardrobeQueryState, patch: Partial<WardrobeQueryState>) {
  return {
    ...current,
    ...patch,
  };
}

function resetWardrobeFilters(
  currentState: WardrobeQueryState,
  setSearchValue: (value: string) => void,
  updateQueryState: (patch: Partial<WardrobeQueryState>) => void,
) {
  setSearchValue(defaultWardrobeQueryState.q);
  updateQueryState(clearWardrobeFilters(currentState));
}

export function ClosetManager({ zones, items }: ClosetManagerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startNavigating] = useTransition();
  const [isFavoritePending, startFavoriteTransition] = useTransition();
  const [localItems, setLocalItems] = useState(items);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(items[0]?.id ?? null);
  const [isCreatingNewItem, setIsCreatingNewItem] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const queryState = useMemo(
    () => parseWardrobeQueryState(Object.fromEntries(searchParams.entries())),
    [searchParams],
  );
  const [searchValue, setSearchValue] = useState(queryState.q);
  const deferredSearchValue = useDeferredValue(searchValue);

  useEffect(() => {
    setLocalItems(items);
  }, [items]);

  useEffect(() => {
    setSearchValue(queryState.q);
  }, [queryState.q]);

  const updateQueryState = useCallback((patch: Partial<WardrobeQueryState>) => {
    const nextState = buildQueryPatch(queryState, patch);
    const queryString = createWardrobeQueryString(nextState);

    startNavigating(() => {
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    });
  }, [pathname, queryState, router]);

  useEffect(() => {
    if (deferredSearchValue === queryState.q) {
      return;
    }

    updateQueryState({ q: deferredSearchValue });
  }, [deferredSearchValue, queryState.q, updateQueryState]);

  const filteredItems = useMemo(
    () => filterAndSortWardrobeItems(localItems, { ...queryState, q: deferredSearchValue }),
    [localItems, queryState, deferredSearchValue],
  );
  const filterOptions = useMemo(() => getWardrobeFilterOptions(localItems), [localItems]);
  const selectedItem = isCreatingNewItem
    ? null
    : localItems.find((item) => item.id === selectedItemId) ?? null;

  useEffect(() => {
    if (!filteredItems.length) {
      if (selectedItemId !== null && !isCreatingNewItem) {
        setSelectedItemId(null);
      }
      return;
    }

    if (isCreatingNewItem) {
      return;
    }

    const stillVisible = filteredItems.some((item) => item.id === selectedItemId);
    if (!stillVisible) {
      setSelectedItemId(filteredItems[0]?.id ?? null);
    }
  }, [filteredItems, isCreatingNewItem, selectedItemId]);

  const hasActiveFilters = Boolean(
    queryState.q ||
      queryState.category ||
      queryState.occasion ||
      queryState.season ||
      queryState.brand ||
      queryState.zone ||
      queryState.status,
  );

  const handleFavoriteToggle = (itemId: string, favorite: boolean) => {
    setLocalItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, favorite } : item)),
    );

    startFavoriteTransition(async () => {
      const result = await setClothingItemFavoriteAction(itemId, favorite);

      if (!result.success) {
        setLocalItems((current) =>
          current.map((item) => (item.id === itemId ? { ...item, favorite: !favorite } : item)),
        );
        notify.error("Favorite update failed", result.message);
        return;
      }

      notify.success("Wardrobe updated", result.message);
      router.refresh();
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.95fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader className="gap-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <Badge>Closet inventory</Badge>
                <CardTitle className="mt-3 text-2xl">Wardrobe browser</CardTitle>
                <CardDescription className="mt-2">
                  Search, filter, and sort your wardrobe while keeping every item ready for editing.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="rounded-full border border-border/70 bg-background p-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={queryState.view === "list" ? "default" : "ghost"}
                    onClick={() => updateQueryState({ view: "list" })}
                  >
                    <List className="mr-2 h-4 w-4" />
                    List
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={queryState.view === "grid" ? "default" : "ghost"}
                    onClick={() => updateQueryState({ view: "grid" })}
                  >
                    <LayoutGrid className="mr-2 h-4 w-4" />
                    Grid
                  </Button>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setIsCreatingNewItem(true);
                    setSelectedItemId(null);
                    setEditorKey((current) => current + 1);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add item
                </Button>
              </div>
            </div>

            <div className="grid gap-3 xl:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))]">
              <div className="relative xl:col-span-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="Search by item, color, brand, pattern..."
                  className="flex h-11 w-full rounded-2xl border border-input bg-background/80 pl-11 pr-4 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <NativeSelect
                value={queryState.category}
                onChange={(event) => updateQueryState({ category: event.target.value })}
              >
                <option value="">All categories</option>
                {clothingCategoryOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.replaceAll("_", " ")}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                value={queryState.status}
                onChange={(event) => updateQueryState({ status: event.target.value })}
              >
                <option value="">All statuses</option>
                {clothingStatusOptions.map((option) => (
                  <option key={option} value={option}>
                    {getClothingItemStatusLabel(option)}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                value={queryState.sort}
                onChange={(event) =>
                  updateQueryState({ sort: event.target.value as WardrobeQueryState["sort"] })
                }
              >
                <option value="recent">Recently added</option>
                <option value="most-used">Most used</option>
                <option value="alphabetical">Alphabetical</option>
              </NativeSelect>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <NativeSelect
                value={queryState.occasion}
                onChange={(event) => updateQueryState({ occasion: event.target.value })}
              >
                <option value="">All occasions</option>
                {occasionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                value={queryState.season}
                onChange={(event) => updateQueryState({ season: event.target.value })}
              >
                <option value="">All seasons</option>
                {seasonOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                value={queryState.brand}
                onChange={(event) => updateQueryState({ brand: event.target.value })}
              >
                <option value="">All brands</option>
                {filterOptions.brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                value={queryState.zone}
                onChange={(event) => updateQueryState({ zone: event.target.value })}
              >
                <option value="">All closet zones</option>
                {filterOptions.zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <SlidersHorizontal className="h-4 w-4" />
                <span>
                  {filteredItems.length} of {localItems.length} items
                </span>
                {isNavigating ? <Badge variant="outline">Syncing</Badge> : null}
              </div>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => resetWardrobeFilters(queryState, setSearchValue, updateQueryState)}
                >
                  Reset filters
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            {localItems.length === 0 ? (
              <EmptyState
                title="No clothing items yet"
                description="Start by adding your first item with complete wardrobe metadata."
                icon={Shirt}
                actionLabel="Add first item"
              />
            ) : filteredItems.length === 0 ? (
              <Card className="border-dashed bg-background/50 shadow-none">
                <CardHeader className="items-center text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                    <Search className="h-6 w-6" />
                  </div>
                  <CardTitle>No matching items</CardTitle>
                  <CardDescription className="max-w-md">
                    Adjust your search, filters, or sort to find items in your wardrobe.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center pt-0">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => resetWardrobeFilters(queryState, setSearchValue, updateQueryState)}
                  >
                    Clear filters
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div
                className={
                  queryState.view === "grid"
                    ? "grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
                    : "space-y-3"
                }
              >
                {filteredItems.map((item) => (
                  <WardrobeItemCard
                    key={item.id}
                    item={item}
                    view={queryState.view}
                    isSelected={selectedItemId === item.id}
                    isTogglingFavorite={isFavoritePending}
                    onSelect={() => {
                      setIsCreatingNewItem(false);
                      setSelectedItemId(item.id);
                      setEditorKey((current) => current + 1);
                    }}
                    onToggleFavorite={() => handleFavoriteToggle(item.id, !item.favorite)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      <div key={editorKey}>
        <ClothingItemForm
          zones={zones}
          item={selectedItem}
          onSaved={() => {
            setIsCreatingNewItem(false);
            setEditorKey((current) => current + 1);
          }}
        />
        {selectedItem ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <PencilLine className="h-4 w-4" />
            Editing metadata for `{selectedItem.name}`.
          </div>
        ) : null}
      </div>
    </div>
  );
}
