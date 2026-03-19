import { ClosetCategory, TripType } from "@prisma/client";
import { filterPackingEligibleItems } from "@/features/wardrobe/packing";
import type {
  ExcludedPackingItem,
  GeneratedPackingItem,
  PackingGap,
  PackingOutfit,
  PackingPlanResult,
  PackingTripRequest,
  PackingWardrobeItem,
} from "@/features/packing/types";

const topCategorySet = new Set<ClosetCategory>([
  ClosetCategory.TOP,
  ClosetCategory.FORMAL,
  ClosetCategory.ACTIVEWEAR,
  ClosetCategory.LOUNGEWEAR,
]);

function normalizeText(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function getTripDayCount(startDate: Date, endDate: Date) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  const diffMs = end.getTime() - start.getTime();
  return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1);
}

function buildExcludedItems(items: PackingWardrobeItem[]): ExcludedPackingItem[] {
  return items
    .filter((item) => !filterPackingEligibleItems([item]).length)
    .map((item) => ({
      id: item.id,
      name: item.name,
      status: item.status,
      reason: `${item.status.replaceAll("_", " ").toLowerCase()} items are excluded from packing recommendations.`,
    }));
}

function scoreItem(item: PackingWardrobeItem, trip: PackingTripRequest) {
  let score = 0;
  const requestedOccasions = trip.occasionMix.map(normalizeText);

  if (item.favorite) {
    score += 10;
  }

  score += Math.max(0, 10 - item.wearCount);

  if (
    requestedOccasions.some((occasion) =>
      item.occasionTags.map(normalizeText).includes(occasion),
    )
  ) {
    score += 12;
  }

  if (trip.tripType === TripType.BUSINESS && item.category === ClosetCategory.FORMAL) {
    score += 12;
  }

  if (trip.tripType === TripType.BEACH && item.category === ClosetCategory.FOOTWEAR) {
    score += 4;
  }

  return score;
}

function sortForTrip(items: PackingWardrobeItem[], trip: PackingTripRequest) {
  return [...items].sort((left, right) => scoreItem(right, trip) - scoreItem(left, trip));
}

function computeCategoryTargets(trip: PackingTripRequest) {
  const days = getTripDayCount(trip.startDate, trip.endDate);
  const hasOffice = trip.occasionMix.some((occasion) => normalizeText(occasion) === "office");
  const hasEvent = trip.occasionMix.some((occasion) => ["event", "evening"].includes(normalizeText(occasion)));
  const hasWorkout = trip.occasionMix.some((occasion) => normalizeText(occasion) === "workout");

  return {
    top: Math.max(2, Math.min(days + 1, days + (trip.tripType === TripType.BUSINESS ? 1 : 0))),
    bottom: Math.max(1, Math.ceil(days / 2)),
    footwear: hasEvent || trip.tripType === TripType.BUSINESS || days >= 4 ? 2 : 1,
    outerwear: trip.tripType === TripType.BUSINESS || trip.tripType === TripType.ADVENTURE ? 1 : 0,
    formal: hasOffice || trip.tripType === TripType.BUSINESS || trip.tripType === TripType.EVENT ? 1 : 0,
    activewear: hasWorkout || trip.tripType === TripType.ADVENTURE ? 1 : 0,
    accessory: hasEvent ? 1 : 0,
  };
}

function uniqueById(items: PackingWardrobeItem[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

function takeItems(
  items: PackingWardrobeItem[],
  predicate: (item: PackingWardrobeItem) => boolean,
  count: number,
  reason: string,
): GeneratedPackingItem[] {
  return uniqueById(items.filter(predicate))
    .slice(0, count)
    .map((item) => ({
      name: item.name,
      quantity: 1,
      recommended: true,
      clothingItemId: item.id,
      reason,
    }));
}

function deriveGapName(category: ClosetCategory | "GENERAL") {
  return category === "GENERAL"
    ? "Additional coverage"
    : `${category.replaceAll("_", " ").toLowerCase()} coverage`;
}

function buildMissingItem(category: ClosetCategory | "GENERAL", missingQuantity: number, reason: string): PackingGap {
  return {
    category,
    title: `Missing ${deriveGapName(category)}`,
    reason,
    missingQuantity,
  };
}

export function generatePackingPlan(input: {
  trip: PackingTripRequest;
  wardrobeItems: PackingWardrobeItem[];
  outfits: PackingOutfit[];
}): PackingPlanResult {
  const eligibleItems = sortForTrip(filterPackingEligibleItems(input.wardrobeItems), input.trip);
  const targets = computeCategoryTargets(input.trip);
  const reasons: string[] = [];
  const missingItems: PackingGap[] = [];
  const packedItems: GeneratedPackingItem[] = [];

  const topItems = takeItems(
    eligibleItems,
    (item) => topCategorySet.has(item.category),
    targets.top,
    "Supports core day-to-day trip coverage.",
  );
  packedItems.push(...topItems);
  if (topItems.length < targets.top) {
    missingItems.push(
      buildMissingItem(
        ClosetCategory.TOP,
        targets.top - topItems.length,
        "You do not have enough available top coverage for this trip length.",
      ),
    );
  }

  const bottomItems = takeItems(
    eligibleItems,
    (item) => item.category === ClosetCategory.BOTTOM,
    targets.bottom,
    "Balances repeat wear across trip days.",
  );
  packedItems.push(...bottomItems);
  if (bottomItems.length < targets.bottom) {
    missingItems.push(
      buildMissingItem(
        ClosetCategory.BOTTOM,
        targets.bottom - bottomItems.length,
        "Bottom coverage is short for the number of planned days.",
      ),
    );
  }

  const footwearItems = takeItems(
    eligibleItems,
    (item) => item.category === ClosetCategory.FOOTWEAR,
    targets.footwear,
    "Footwear recommendation matched to trip duration and occasion mix.",
  );
  packedItems.push(...footwearItems);
  if (footwearItems.length < targets.footwear) {
    missingItems.push(
      buildMissingItem(
        ClosetCategory.FOOTWEAR,
        targets.footwear - footwearItems.length,
        "Footwear options are limited for this trip plan.",
      ),
    );
  }

  if (targets.outerwear > 0) {
    const outerwearItems = takeItems(
      eligibleItems,
      (item) => item.category === ClosetCategory.OUTERWEAR,
      targets.outerwear,
      "Layer support based on trip type and likely weather changes.",
    );
    packedItems.push(...outerwearItems);
    if (outerwearItems.length < targets.outerwear) {
      missingItems.push(
        buildMissingItem(
          ClosetCategory.OUTERWEAR,
          targets.outerwear - outerwearItems.length,
          "A light layer would strengthen weather flexibility for this trip.",
        ),
      );
    }
  }

  if (targets.formal > 0) {
    const formalItems = takeItems(
      eligibleItems,
      (item) => item.category === ClosetCategory.FORMAL,
      targets.formal,
      "Formal coverage matched to office or event moments in the trip.",
    );
    packedItems.push(...formalItems);
    if (formalItems.length < targets.formal) {
      missingItems.push(
        buildMissingItem(
          ClosetCategory.FORMAL,
          targets.formal - formalItems.length,
          "A dressier option is missing for the current occasion mix.",
        ),
      );
    }
  }

  if (targets.activewear > 0) {
    const activewearItems = takeItems(
      eligibleItems,
      (item) => item.category === ClosetCategory.ACTIVEWEAR,
      targets.activewear,
      "Activewear matched to workout or adventure moments in the trip.",
    );
    packedItems.push(...activewearItems);
  }

  if (targets.accessory > 0) {
    const accessoryItems = takeItems(
      eligibleItems,
      (item) => item.category === ClosetCategory.ACCESSORY,
      targets.accessory,
      "Accessory support for dressier moments.",
    );
    packedItems.push(...accessoryItems);
  }

  const outfitCoverage = input.outfits.filter((outfit) =>
    outfit.items.some((item) => packedItems.some((packedItem) => packedItem.clothingItemId === item.clothingItemId)),
  ).length;

  reasons.push(`Trip length suggests ${getTripDayCount(input.trip.startDate, input.trip.endDate)} day coverage.`);
  reasons.push(`${packedItems.filter((item) => item.clothingItemId).length} wardrobe items were recommended from currently available inventory.`);
  reasons.push(`${buildExcludedItems(input.wardrobeItems).length} unavailable items were excluded from packing suggestions.`);
  if (outfitCoverage > 0) {
    reasons.push(`${outfitCoverage} saved outfit pattern${outfitCoverage === 1 ? "" : "s"} align${outfitCoverage === 1 ? "s" : ""} with the suggested pack.`);
  }

  const dedupedItems = uniqueById(
    packedItems
      .map((item) => eligibleItems.find((eligibleItem) => eligibleItem.id === item.clothingItemId))
      .filter((item): item is PackingWardrobeItem => Boolean(item)),
  ).map((item) => packedItems.find((packedItem) => packedItem.clothingItemId === item.id) as GeneratedPackingItem);

  return {
    items: dedupedItems,
    missingItems,
    excludedItems: buildExcludedItems(input.wardrobeItems),
    reasons,
  };
}
