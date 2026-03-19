import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { filterRecommendationEligibleItems } from "@/features/recommendations/service";

export type RecommendationWeatherInput = {
  temperatureC?: number | null;
  condition?: string | null;
  precipitation?: boolean;
};

export type RecommendationWardrobeItem = {
  id: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  favorite: boolean;
  wearCount: number;
  occasionTags: string[];
  seasonTags: string[];
};

export type RecommendationOutfitCandidate = {
  id: string;
  name: string;
  occasion?: string | null;
  isFavorite: boolean;
  wornAt?: Date | null;
  items: RecommendationWardrobeItem[];
  source: "saved_outfit" | "generated";
};

export type RecommendationRequest = {
  occasion?: string | null;
  season?: string | null;
  weather?: RecommendationWeatherInput;
  stylePreferences: string[];
  commonUseCases: string[];
  wardrobeGoals: string[];
  fitPreferences: string[];
  wardrobeItems: RecommendationWardrobeItem[];
  savedOutfits: Array<Omit<RecommendationOutfitCandidate, "source">>;
};

export type RankedRecommendation = {
  candidateId: string;
  source: "saved_outfit" | "generated";
  name: string;
  itemIds: string[];
  reasons: string[];
  confidenceScore: number;
  score: number;
  completeness: {
    hasCoreTop: boolean;
    hasBottom: boolean;
    hasFootwear: boolean;
    hasLayer: boolean;
  };
};

export type RecommendationResult = {
  primaryRecommendation: RankedRecommendation | null;
  backupRecommendation: RankedRecommendation | null;
};

type ScoredCandidate = RankedRecommendation & {
  signature: string;
};

function normalizeText(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function hasTag(tags: string[], value: string | null | undefined) {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return false;
  }

  return tags.some((tag) => normalizeText(tag) === normalizedValue);
}

function buildCompleteness(items: RecommendationWardrobeItem[]) {
  const categories = new Set(items.map((item) => item.category));

  return {
    hasCoreTop:
      categories.has(ClosetCategory.TOP) ||
      categories.has(ClosetCategory.FORMAL) ||
      categories.has(ClosetCategory.ACTIVEWEAR) ||
      categories.has(ClosetCategory.LOUNGEWEAR),
    hasBottom: categories.has(ClosetCategory.BOTTOM),
    hasFootwear: categories.has(ClosetCategory.FOOTWEAR),
    hasLayer: categories.has(ClosetCategory.OUTERWEAR),
  };
}

function computeConfidence(score: number) {
  return Math.max(20, Math.min(95, 45 + Math.round(score / 2)));
}

function buildSignature(items: RecommendationWardrobeItem[]) {
  return items
    .map((item) => item.id)
    .sort()
    .join("|");
}

function buildSavedOutfitCandidates(
  savedOutfits: RecommendationRequest["savedOutfits"],
): RecommendationOutfitCandidate[] {
  return savedOutfits.map((outfit) => ({
    ...outfit,
    source: "saved_outfit",
  }));
}

function sortItemsForGeneration(items: RecommendationWardrobeItem[], request: RecommendationRequest) {
  const requestedOccasion = normalizeText(request.occasion);
  const requestedSeason = normalizeText(request.season);

  return [...items].sort((left, right) => {
    const leftOccasionScore = hasTag(left.occasionTags, requestedOccasion) ? 1 : 0;
    const rightOccasionScore = hasTag(right.occasionTags, requestedOccasion) ? 1 : 0;

    if (leftOccasionScore !== rightOccasionScore) {
      return rightOccasionScore - leftOccasionScore;
    }

    const leftSeasonScore = hasTag(left.seasonTags, requestedSeason) ? 1 : 0;
    const rightSeasonScore = hasTag(right.seasonTags, requestedSeason) ? 1 : 0;

    if (leftSeasonScore !== rightSeasonScore) {
      return rightSeasonScore - leftSeasonScore;
    }

    if (left.favorite !== right.favorite) {
      return Number(right.favorite) - Number(left.favorite);
    }

    return left.wearCount - right.wearCount;
  });
}

function uniqueById(items: RecommendationWardrobeItem[]) {
  const seen = new Set<string>();

  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  });
}

function buildGeneratedCandidates(request: RecommendationRequest): RecommendationOutfitCandidate[] {
  const eligibleItems = sortItemsForGeneration(
    filterRecommendationEligibleItems(request.wardrobeItems),
    request,
  );

  const byCategory = new Map<ClosetCategory, RecommendationWardrobeItem[]>();

  for (const item of eligibleItems) {
    const existing = byCategory.get(item.category) ?? [];
    existing.push(item);
    byCategory.set(item.category, existing);
  }

  const coreCandidates = [
    ...(byCategory.get(ClosetCategory.TOP) ?? []),
    ...(byCategory.get(ClosetCategory.FORMAL) ?? []),
    ...(byCategory.get(ClosetCategory.ACTIVEWEAR) ?? []),
    ...(byCategory.get(ClosetCategory.LOUNGEWEAR) ?? []),
  ].slice(0, 3);
  const bottomCandidates = (byCategory.get(ClosetCategory.BOTTOM) ?? []).slice(0, 3);
  const footwearCandidates = (byCategory.get(ClosetCategory.FOOTWEAR) ?? []).slice(0, 2);
  const layerCandidates = (byCategory.get(ClosetCategory.OUTERWEAR) ?? []).slice(0, 2);
  const accessoryCandidates = (byCategory.get(ClosetCategory.ACCESSORY) ?? []).slice(0, 1);

  const shouldPreferLayer =
    (request.weather?.temperatureC != null && request.weather.temperatureC < 20) ||
    Boolean(request.weather?.precipitation) ||
    normalizeText(request.season) === "winter";

  const combinations: RecommendationOutfitCandidate[] = [];

  for (const coreItem of coreCandidates) {
    for (const bottomItem of bottomCandidates.length ? bottomCandidates : [null]) {
      for (const footwearItem of footwearCandidates.length ? footwearCandidates : [null]) {
        const items = uniqueById(
          [
            coreItem,
            bottomItem,
            footwearItem,
            shouldPreferLayer ? layerCandidates[0] : null,
            accessoryCandidates[0],
          ].filter(Boolean) as RecommendationWardrobeItem[],
        );

        if (!items.length) {
          continue;
        }

        combinations.push({
          id: `generated:${items.map((item) => item.id).join("-")}`,
          name: `${request.occasion || "Everyday"} recommendation`,
          occasion: request.occasion ?? null,
          isFavorite: items.some((item) => item.favorite),
          wornAt: null,
          items,
          source: "generated",
        });
      }
    }
  }

  return combinations.slice(0, 6);
}

function scoreCandidate(
  candidate: RecommendationOutfitCandidate,
  request: RecommendationRequest,
): ScoredCandidate | null {
  const availableItems = filterRecommendationEligibleItems(candidate.items);

  if (availableItems.length !== candidate.items.length) {
    return null;
  }

  const completeness = buildCompleteness(candidate.items);
  const reasons: string[] = [];
  let score = 0;

  if (!(completeness.hasCoreTop && completeness.hasBottom && completeness.hasFootwear)) {
    return null;
  }

  const normalizedOccasion = normalizeText(request.occasion);
  const normalizedSeason = normalizeText(request.season);

  if (normalizedOccasion) {
    if (normalizeText(candidate.occasion) === normalizedOccasion) {
      score += 30;
      reasons.push(`Matches the ${request.occasion} occasion directly.`);
    } else if (candidate.items.some((item) => hasTag(item.occasionTags, normalizedOccasion))) {
      score += 18;
      reasons.push(`Several pieces are tagged for ${request.occasion}.`);
    } else {
      score -= 12;
      reasons.push(`This look is less aligned to ${request.occasion}.`);
    }
  }

  if (normalizedSeason) {
    const seasonMatches = candidate.items.filter((item) => hasTag(item.seasonTags, normalizedSeason)).length;

    if (seasonMatches >= 2) {
      score += 16;
      reasons.push(`The outfit aligns well with ${request.season}.`);
    } else if (seasonMatches === 1) {
      score += 6;
      reasons.push(`At least one piece is tagged for ${request.season}.`);
    } else {
      score -= 8;
      reasons.push(`Season support for ${request.season} is limited.`);
    }
  }

  const temperatureC = request.weather?.temperatureC ?? null;

  if (temperatureC != null) {
    if (temperatureC < 20 && completeness.hasLayer) {
      score += 10;
      reasons.push("Includes a layer for cooler weather.");
    } else if (temperatureC < 20 && !completeness.hasLayer) {
      score -= 10;
      reasons.push("May feel incomplete for cooler weather without a layer.");
    }

    if (temperatureC >= 28 && completeness.hasLayer) {
      score -= 6;
      reasons.push("A layer may be unnecessary in warmer weather.");
    }
  }

  if (request.weather?.precipitation && completeness.hasLayer) {
    score += 4;
    reasons.push("The layered build is safer for wet conditions.");
  }

  const favoriteCount = candidate.items.filter((item) => item.favorite).length;

  if (favoriteCount > 0) {
    const favoriteScore = Math.min(15, favoriteCount * 5);
    score += favoriteScore;
    reasons.push(`Uses ${favoriteCount} favorite ${favoriteCount === 1 ? "piece" : "pieces"}.`);
  }

  const averageWearCount =
    candidate.items.reduce((total, item) => total + item.wearCount, 0) / candidate.items.length;

  if (averageWearCount <= 2) {
    score += 12;
    reasons.push("Promotes underused pieces for better wardrobe rotation.");
  } else if (averageWearCount <= 8) {
    score += 4;
    reasons.push("Balances familiar pieces without overusing them.");
  } else if (averageWearCount >= 15) {
    score -= 8;
    reasons.push("Relies on heavily worn items that may need a break.");
  }

  score += 18;
  reasons.push("The outfit is structurally complete.");

  const preferenceAnchors = [
    ...request.stylePreferences,
    ...request.commonUseCases,
    ...request.wardrobeGoals,
    ...request.fitPreferences,
  ].map(normalizeText);

  if (
    preferenceAnchors.some(
      (anchor) =>
        anchor && (anchor === normalizeText(candidate.occasion) || normalizeText(candidate.name).includes(anchor)),
    )
  ) {
    score += 8;
    reasons.push("Aligns with saved preference and use-case signals.");
  }

  if (candidate.source === "saved_outfit") {
    score += 8;
    reasons.push("Built from a previously saved outfit, so compatibility risk is lower.");

    if (candidate.isFavorite) {
      score += 6;
      reasons.push("This saved outfit is already a favorite.");
    }

    if (candidate.wornAt) {
      const ageInDays = Math.floor((Date.now() - candidate.wornAt.getTime()) / (1000 * 60 * 60 * 24));

      if (ageInDays <= 3) {
        score -= 6;
        reasons.push("It was worn recently, so rotation value is lower.");
      } else if (ageInDays >= 14) {
        score += 6;
        reasons.push("It has not been worn recently, which improves rotation value.");
      }
    }
  }

  const signature = buildSignature(candidate.items);

  return {
    candidateId: candidate.id,
    source: candidate.source,
    name: candidate.name,
    itemIds: candidate.items.map((item) => item.id),
    reasons: [...new Set(reasons)],
    confidenceScore: computeConfidence(score),
    score,
    completeness,
    signature,
  };
}

export function recommendOutfits(request: RecommendationRequest): RecommendationResult {
  const savedCandidates = buildSavedOutfitCandidates(request.savedOutfits);
  const generatedCandidates = buildGeneratedCandidates(request);
  const scoredCandidates = [...savedCandidates, ...generatedCandidates]
    .map((candidate) => scoreCandidate(candidate, request))
    .filter((candidate): candidate is ScoredCandidate => Boolean(candidate))
    .sort((left, right) => right.score - left.score);

  const dedupedCandidates: ScoredCandidate[] = [];
  const seenSignatures = new Set<string>();

  for (const candidate of scoredCandidates) {
    if (seenSignatures.has(candidate.signature)) {
      continue;
    }

    seenSignatures.add(candidate.signature);
    dedupedCandidates.push(candidate);
  }

  return {
    primaryRecommendation: dedupedCandidates[0] ?? null,
    backupRecommendation: dedupedCandidates[1] ?? null,
  };
}
