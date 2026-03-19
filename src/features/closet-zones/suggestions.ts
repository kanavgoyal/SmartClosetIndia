import type { ClosetZoneOption, EditableClothingItem } from "@/features/wardrobe/types";

export type ClosetZoneSummary = ClosetZoneOption & {
  description?: string | null;
  itemCount: number;
  favoriteItemCount: number;
  dominantCategory: string | null;
};

export type OrganizationSuggestion = {
  title: string;
  description: string;
  tone: "default" | "caution";
};

function zoneItems(zoneId: string, items: EditableClothingItem[]) {
  return items.filter((item) => item.zoneId === zoneId);
}

export function buildClosetZoneSummaries(
  zones: Array<ClosetZoneOption & { description?: string | null }>,
  items: EditableClothingItem[],
): ClosetZoneSummary[] {
  return zones.map((zone) => {
    const itemsInZone = zoneItems(zone.id, items);
    const categoryCounts = itemsInZone.reduce<Record<string, number>>((counts, item) => {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
      return counts;
    }, {});
    const dominantCategory =
      Object.entries(categoryCounts).sort((left, right) => right[1] - left[1])[0]?.[0] ?? null;

    return {
      ...zone,
      itemCount: itemsInZone.length,
      favoriteItemCount: itemsInZone.filter((item) => item.favorite).length,
      dominantCategory,
    };
  });
}

export function buildOrganizationSuggestions(
  zones: Array<ClosetZoneOption & { description?: string | null }>,
  items: EditableClothingItem[],
): OrganizationSuggestion[] {
  const summaries = buildClosetZoneSummaries(zones, items);
  const suggestions: OrganizationSuggestion[] = [];
  const unassignedCount = items.filter((item) => !item.zoneId).length;

  if (unassignedCount > 0) {
    suggestions.push({
      title: "Assign loose items",
      description: `${unassignedCount} wardrobe item${unassignedCount === 1 ? "" : "s"} still ${unassignedCount === 1 ? "does" : "do"} not have a closet zone.`,
      tone: "caution",
    });
  }

  summaries
    .filter((zone) => zone.itemCount === 0)
    .slice(0, 2)
    .forEach((zone) => {
      suggestions.push({
        title: `Repurpose ${zone.name}`,
        description: "This zone is empty right now. Use it for overflow categories, off-season items, or laundry staging.",
        tone: "default",
      });
    });

  summaries
    .filter((zone) => zone.itemCount >= 8)
    .slice(0, 2)
    .forEach((zone) => {
      suggestions.push({
        title: `Split ${zone.name}`,
        description: `${zone.itemCount} items live here. Consider separating by category, occasion, or frequency of use to reduce clutter.`,
        tone: "caution",
      });
    });

  summaries
    .filter((zone) => zone.favoriteItemCount >= 3)
    .slice(0, 1)
    .forEach((zone) => {
      suggestions.push({
        title: "Keep favorites within reach",
        description: `${zone.favoriteItemCount} favorite items already live in ${zone.name}. Keep that zone easy to access for daily rotation.`,
        tone: "default",
      });
    });

  return suggestions.slice(0, 4);
}

export function buildZoneDetailSuggestions(
  zone: ClosetZoneSummary,
  items: EditableClothingItem[],
): OrganizationSuggestion[] {
  const suggestions: OrganizationSuggestion[] = [];
  const itemsInZone = items.filter((item) => item.zoneId === zone.id);
  const unavailableCount = itemsInZone.filter((item) => item.status !== "AVAILABLE").length;

  if (zone.itemCount === 0) {
    suggestions.push({
      title: "Put this zone to work",
      description: "Use this empty zone for a focused category such as workwear, occasion pieces, or storage rotation.",
      tone: "default",
    });
  }

  if (zone.itemCount >= 8) {
    suggestions.push({
      title: "Reduce crowding",
      description: "This zone is carrying a heavier load. Split high-volume categories across a second zone to keep retrieval fast.",
      tone: "caution",
    });
  }

  if (zone.dominantCategory) {
    suggestions.push({
      title: "Preserve category clustering",
      description: `${zone.dominantCategory.replaceAll("_", " ")} is the dominant category here. Keep adjacent items in the same family for faster outfit building.`,
      tone: "default",
    });
  }

  if (unavailableCount > 0) {
    suggestions.push({
      title: "Review unavailable pieces",
      description: `${unavailableCount} item${unavailableCount === 1 ? "" : "s"} in this zone ${unavailableCount === 1 ? "is" : "are"} not currently available. Move long-term laundry or storage items if this zone should stay daily-ready.`,
      tone: "caution",
    });
  }

  return suggestions.slice(0, 4);
}
