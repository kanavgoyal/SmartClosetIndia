import { z } from "zod";
import type { EditableClothingItem } from "@/features/wardrobe/types";

export const wardrobeViewOptions = ["list", "grid"] as const;
export const wardrobeSortOptions = ["recent", "most-used", "alphabetical"] as const;

export const defaultWardrobeQueryState = {
  q: "",
  view: "list",
  sort: "recent",
  category: "",
  occasion: "",
  season: "",
  brand: "",
  zone: "",
  status: "",
} as const;

export const wardrobeQuerySchema = z.object({
  q: z.string().optional().default(defaultWardrobeQueryState.q),
  view: z.enum(wardrobeViewOptions).optional().default(defaultWardrobeQueryState.view),
  sort: z.enum(wardrobeSortOptions).optional().default(defaultWardrobeQueryState.sort),
  category: z.string().optional().default(defaultWardrobeQueryState.category),
  occasion: z.string().optional().default(defaultWardrobeQueryState.occasion),
  season: z.string().optional().default(defaultWardrobeQueryState.season),
  brand: z.string().optional().default(defaultWardrobeQueryState.brand),
  zone: z.string().optional().default(defaultWardrobeQueryState.zone),
  status: z.string().optional().default(defaultWardrobeQueryState.status),
});

export type WardrobeQueryState = z.infer<typeof wardrobeQuerySchema>;

export function parseWardrobeQueryState(input: Record<string, string | string[] | undefined>) {
  const normalized = Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );

  return wardrobeQuerySchema.parse(normalized);
}

export function createWardrobeQueryString(state: WardrobeQueryState) {
  const params = new URLSearchParams();

  Object.entries(state).forEach(([key, value]) => {
    if (!value) {
      return;
    }

    params.set(key, value);
  });

  return params.toString();
}

export function clearWardrobeFilters(state: WardrobeQueryState): WardrobeQueryState {
  return {
    ...state,
    q: defaultWardrobeQueryState.q,
    category: defaultWardrobeQueryState.category,
    occasion: defaultWardrobeQueryState.occasion,
    season: defaultWardrobeQueryState.season,
    brand: defaultWardrobeQueryState.brand,
    zone: defaultWardrobeQueryState.zone,
    status: defaultWardrobeQueryState.status,
  };
}

export function getWardrobeFilterOptions(items: EditableClothingItem[]) {
  return {
    brands: Array.from(
      new Set(items.map((item) => item.brand).filter((brand): brand is string => Boolean(brand))),
    ).sort(),
    zones: Array.from(
      new Set(items.map((item) => item.zone?.name).filter((zone): zone is string => Boolean(zone))),
    ).sort(),
  };
}

function matchesSearch(item: EditableClothingItem, query: string) {
  if (!query) {
    return true;
  }

  const haystack = [
    item.name,
    item.category,
    item.subcategory,
    item.brand,
    item.primaryColor,
    item.attributes?.pattern,
    item.zone?.name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

export function filterAndSortWardrobeItems(
  items: EditableClothingItem[],
  state: WardrobeQueryState,
) {
  const filtered = items.filter((item) => {
    if (!matchesSearch(item, state.q)) {
      return false;
    }

    if (state.category && item.category !== state.category) {
      return false;
    }

    if (state.occasion && !item.occasionTags.includes(state.occasion)) {
      return false;
    }

    if (state.season && !item.seasonTags.includes(state.season)) {
      return false;
    }

    if (state.brand && item.brand !== state.brand) {
      return false;
    }

    if (state.zone && item.zone?.name !== state.zone) {
      return false;
    }

    if (state.status && item.status !== state.status) {
      return false;
    }

    return true;
  });

  return [...filtered].sort((left, right) => {
    switch (state.sort) {
      case "alphabetical":
        return left.name.localeCompare(right.name);
      case "most-used":
        return right.wearCount - left.wearCount || right.updatedAt.getTime() - left.updatedAt.getTime();
      case "recent":
      default:
        return right.createdAt.getTime() - left.createdAt.getTime();
    }
  });
}
