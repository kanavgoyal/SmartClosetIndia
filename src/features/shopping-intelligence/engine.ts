import { ClosetCategory } from "@prisma/client";
import type {
  BuyWithPurposeRecommendation,
  CompatibilityAnalysis,
  DuplicateWarning,
  ShoppingIntelligenceRequest,
  ShoppingWishlistCandidate,
  WardrobeGap,
  WishlistInsight,
  ShoppingWardrobeItem,
  ShoppingOutfit,
  ShoppingIntelligenceResult,
} from "@/features/shopping-intelligence/types";

const topLikeCategories = new Set<ClosetCategory>([
  ClosetCategory.TOP,
  ClosetCategory.FORMAL,
  ClosetCategory.ACTIVEWEAR,
  ClosetCategory.LOUNGEWEAR,
]);

const availableStatuses = new Set(["AVAILABLE"]);

function normalizeText(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function isAvailable(item: ShoppingWardrobeItem) {
  return availableStatuses.has(item.status);
}

function getAvailableItems(items: ShoppingWardrobeItem[]) {
  return items.filter(isAvailable);
}

function countByCategory(items: ShoppingWardrobeItem[]) {
  return items.reduce<Record<string, number>>((counts, item) => {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
    return counts;
  }, {});
}

function getTopLikeCount(items: ShoppingWardrobeItem[]) {
  return items.filter((item) => topLikeCategories.has(item.category)).length;
}

function getBaseOutfitCount(items: ShoppingWardrobeItem[]) {
  const topCount = Math.max(0, getTopLikeCount(items));
  const bottomCount = Math.max(0, items.filter((item) => item.category === ClosetCategory.BOTTOM).length);
  const footwearCount = Math.max(0, items.filter((item) => item.category === ClosetCategory.FOOTWEAR).length);

  return topCount * bottomCount * footwearCount;
}

function getCombinationCountForCategory(
  category: ClosetCategory | null | undefined,
  items: ShoppingWardrobeItem[],
) {
  const availableItems = getAvailableItems(items);
  const topCount = getTopLikeCount(availableItems);
  const bottomCount = availableItems.filter((item) => item.category === ClosetCategory.BOTTOM).length;
  const footwearCount = availableItems.filter((item) => item.category === ClosetCategory.FOOTWEAR).length;
  const baseOutfitCount = getBaseOutfitCount(availableItems);

  switch (category) {
    case ClosetCategory.TOP:
    case ClosetCategory.FORMAL:
    case ClosetCategory.ACTIVEWEAR:
    case ClosetCategory.LOUNGEWEAR:
      return bottomCount * footwearCount;
    case ClosetCategory.BOTTOM:
      return topCount * footwearCount;
    case ClosetCategory.FOOTWEAR:
      return topCount * bottomCount;
    case ClosetCategory.OUTERWEAR:
    case ClosetCategory.ACCESSORY:
      return baseOutfitCount;
    default:
      return Math.max(baseOutfitCount, 0);
  }
}

function buildCoreWardrobeGaps(request: ShoppingIntelligenceRequest): WardrobeGap[] {
  const availableItems = getAvailableItems(request.wardrobeItems);
  const counts = countByCategory(availableItems);
  const gaps: WardrobeGap[] = [];

  if (getTopLikeCount(availableItems) === 0) {
    gaps.push({
      category: ClosetCategory.TOP,
      severity: "high",
      title: "Core tops are missing",
      reason: "You need at least one available top-like item to build repeatable daily outfits.",
    });
  }

  if ((counts[ClosetCategory.BOTTOM] ?? 0) === 0) {
    gaps.push({
      category: ClosetCategory.BOTTOM,
      severity: "high",
      title: "Bottom coverage is missing",
      reason: "Without an available bottom, outfit creation and recommendation coverage break down quickly.",
    });
  }

  if ((counts[ClosetCategory.FOOTWEAR] ?? 0) === 0) {
    gaps.push({
      category: ClosetCategory.FOOTWEAR,
      severity: "high",
      title: "Footwear is missing",
      reason: "An available footwear option is required to complete full outfit combinations.",
    });
  }

  const normalizedUseCases = request.profile.commonUseCases.map(normalizeText);
  const normalizedGoals = request.profile.wardrobeGoals.map(normalizeText);

  if (
    normalizedUseCases.includes("office days") &&
    (counts[ClosetCategory.FORMAL] ?? 0) === 0
  ) {
    gaps.push({
      category: ClosetCategory.FORMAL,
      severity: "medium",
      title: "Office-ready pieces are thin",
      reason: "Your use cases include office days, but there are no available formal pieces in rotation.",
    });
  }

  if (
    (normalizedGoals.includes("versatility") || normalizedGoals.includes("capsule wardrobe")) &&
    (counts[ClosetCategory.OUTERWEAR] ?? 0) === 0
  ) {
    gaps.push({
      category: ClosetCategory.OUTERWEAR,
      severity: "medium",
      title: "A layer would increase versatility",
      reason: "A lightweight outer layer would expand weather coverage and increase outfit reuse.",
    });
  }

  return gaps;
}

function buildDuplicateWarning(
  candidate: ShoppingWishlistCandidate,
  items: ShoppingWardrobeItem[],
): DuplicateWarning | null {
  const normalizedName = normalizeText(candidate.name);
  const normalizedBrand = normalizeText(candidate.brand);
  const normalizedColor = normalizeText(candidate.primaryColor);

  const conflicts = items.filter((item) => {
    if (!candidate.category || item.category !== candidate.category) {
      return false;
    }

    const sameBrand = normalizedBrand && normalizeText(item.brand) === normalizedBrand;
    const sameColor = normalizedColor && normalizeText(item.primaryColor) === normalizedColor;
    const similarName =
      normalizedName.length > 0 &&
      (normalizeText(item.name).includes(normalizedName) || normalizedName.includes(normalizeText(item.name)));

    return Boolean((sameBrand && sameColor) || (sameBrand && similarName) || similarName);
  });

  if (!conflicts.length) {
    return null;
  }

  const highConfidenceConflict = conflicts.some((item) => {
    const sameBrand = normalizedBrand && normalizeText(item.brand) === normalizedBrand;
    const sameColor = normalizedColor && normalizeText(item.primaryColor) === normalizedColor;
    return Boolean(sameBrand && sameColor);
  });

  return {
    level: highConfidenceConflict ? "high" : "medium",
    reason: highConfidenceConflict
      ? "You already own a very similar item in the same category, brand, and color family."
      : "This purchase overlaps with an item already in the wardrobe.",
    conflictingItemIds: conflicts.map((item) => item.id),
  };
}

function buildCompatibilityAnalysis(
  candidate: ShoppingWishlistCandidate,
  items: ShoppingWardrobeItem[],
  outfits: ShoppingOutfit[],
  commonUseCases: string[],
): CompatibilityAnalysis {
  const availableItems = getAvailableItems(items);
  const scoreReasons: string[] = [];
  let score = 35;
  const createsCombinations = getCombinationCountForCategory(candidate.category, availableItems);

  if (createsCombinations > 0) {
    score += Math.min(30, createsCombinations * 2);
    scoreReasons.push(`Creates about ${createsCombinations} new combination${createsCombinations === 1 ? "" : "s"} with available wardrobe pieces.`);
  } else {
    score -= 20;
    scoreReasons.push("Does not connect cleanly to enough available items right now.");
  }

  const normalizedOccasions = (candidate.occasionTags ?? []).map(normalizeText);
  const normalizedSeasons = (candidate.seasonTags ?? []).map(normalizeText);
  const normalizedUseCases = commonUseCases.map(normalizeText);

  if (
    normalizedOccasions.some((occasion) =>
      availableItems.some((item) => item.occasionTags.map(normalizeText).includes(occasion)),
    )
  ) {
    score += 12;
    scoreReasons.push("Its occasion profile overlaps with pieces you already use.");
  }

  if (
    normalizedSeasons.some((season) =>
      availableItems.some((item) => item.seasonTags.map(normalizeText).includes(season)),
    )
  ) {
    score += 8;
    scoreReasons.push("Its season profile aligns with your current wardrobe rotation.");
  }

  if (
    normalizedUseCases.some((useCase) =>
      normalizedOccasions.includes(useCase) ||
      normalizeText(candidate.name).includes(useCase) ||
      normalizeText(candidate.notes).includes(useCase),
    )
  ) {
    score += 8;
    scoreReasons.push("Supports a known use case from your profile.");
  }

  const relatedOutfitCount = outfits.filter((outfit) => {
    if (!candidate.category) {
      return false;
    }

    const categories = outfit.items.map((item) => item.category);

    switch (candidate.category) {
      case ClosetCategory.TOP:
      case ClosetCategory.FORMAL:
      case ClosetCategory.ACTIVEWEAR:
      case ClosetCategory.LOUNGEWEAR:
        return categories.includes(ClosetCategory.BOTTOM) && categories.includes(ClosetCategory.FOOTWEAR);
      case ClosetCategory.BOTTOM:
        return categories.some((category) => topLikeCategories.has(category)) && categories.includes(ClosetCategory.FOOTWEAR);
      case ClosetCategory.FOOTWEAR:
        return categories.some((category) => topLikeCategories.has(category)) && categories.includes(ClosetCategory.BOTTOM);
      default:
        return categories.some((category) => topLikeCategories.has(category)) && categories.includes(ClosetCategory.BOTTOM);
    }
  }).length;

  if (relatedOutfitCount > 0) {
    score += Math.min(10, relatedOutfitCount * 2);
    scoreReasons.push("Can slot into outfit structures you already use.");
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    createsCombinations,
    reasons: scoreReasons,
  };
}

function buildPurposeRecommendations(
  gaps: WardrobeGap[],
  items: ShoppingWardrobeItem[],
): BuyWithPurposeRecommendation[] {
  return gaps.map((gap) => ({
    category: gap.category,
    title: `Buy a ${gap.category.replaceAll("_", " ").toLowerCase()} with purpose`,
    reason: gap.reason,
    estimatedCombinations: getCombinationCountForCategory(gap.category, items),
  }));
}

function buildWishlistInsights(request: ShoppingIntelligenceRequest): WishlistInsight[] {
  return (request.wishlistCandidates ?? []).map((candidate) => ({
    wishlistItemId: candidate.id,
    candidateName: candidate.name,
    duplicateWarning: buildDuplicateWarning(candidate, request.wardrobeItems),
    compatibility: buildCompatibilityAnalysis(
      candidate,
      request.wardrobeItems,
      request.outfits,
      request.profile.commonUseCases,
    ),
  }));
}

export function generateShoppingIntelligence(
  request: ShoppingIntelligenceRequest,
): ShoppingIntelligenceResult {
  const gaps = buildCoreWardrobeGaps(request);
  const wishlistInsights = buildWishlistInsights(request);

  return {
    gaps,
    duplicateWarnings: wishlistInsights,
    buyWithPurposeRecommendations: buildPurposeRecommendations(gaps, request.wardrobeItems),
  };
}

export function analyzeWishlistCandidate(
  candidate: ShoppingWishlistCandidate,
  request: Omit<ShoppingIntelligenceRequest, "wishlistCandidates">,
): WishlistInsight {
  return {
    wishlistItemId: candidate.id,
    candidateName: candidate.name,
    duplicateWarning: buildDuplicateWarning(candidate, request.wardrobeItems),
    compatibility: buildCompatibilityAnalysis(
      candidate,
      request.wardrobeItems,
      request.outfits,
      request.profile.commonUseCases,
    ),
  };
}
