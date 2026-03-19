import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import type { LookPhotoAnalysisResult, LookReviewInput, LookReviewResult, LookReviewWardrobeItem } from "@/features/outfit-review/types";

const neutralColors = new Set([
  "black",
  "white",
  "ivory",
  "cream",
  "grey",
  "gray",
  "navy",
  "beige",
  "brown",
  "tan",
  "olive",
  "denim",
]);

const unsafePhraseReplacements: Array<[RegExp, string]> = [
  [/\bugly\b/gi, "less cohesive"],
  [/\bbad\b/gi, "less aligned"],
  [/\bwrong\b/gi, "less suitable"],
  [/\bflattering\b/gi, "balanced"],
  [/\bhide\b/gi, "soften"],
];

function normalizeText(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function sanitizeConstructiveText(value: string) {
  return unsafePhraseReplacements
    .reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), value)
    .replace(/\s+/g, " ")
    .trim();
}

function dedupeAndSanitize(values: string[]) {
  return [...new Set(values.map(sanitizeConstructiveText).filter(Boolean))];
}

function countByCategory(items: LookReviewWardrobeItem[]) {
  const topCategories = new Set<ClosetCategory>([
    ClosetCategory.TOP,
    ClosetCategory.FORMAL,
    ClosetCategory.ACTIVEWEAR,
    ClosetCategory.LOUNGEWEAR,
  ]);

  return {
    tops: items.filter((item) => topCategories.has(item.category)).length,
    bottoms: items.filter((item) => item.category === ClosetCategory.BOTTOM).length,
    footwear: items.filter((item) => item.category === ClosetCategory.FOOTWEAR).length,
    layers: items.filter((item) => item.category === ClosetCategory.OUTERWEAR).length,
    accessories: items.filter((item) => item.category === ClosetCategory.ACCESSORY).length,
  };
}

function scoreStyleCoherence(items: LookReviewWardrobeItem[]) {
  const counts = countByCategory(items);
  let score = 48;
  const suggestions: string[] = [];

  if (counts.tops > 0) {
    score += 15;
  } else {
    score -= 18;
    suggestions.push("Try adding a clear top anchor so the combination feels more intentional.");
  }

  if (counts.bottoms > 0) {
    score += 15;
  } else {
    score -= 18;
    suggestions.push("A defined bottom piece would give the look a more complete base.");
  }

  if (counts.footwear > 0) {
    score += 15;
  } else {
    score -= 14;
    suggestions.push("Including footwear will make the outfit easier to judge as a complete look.");
  }

  if (counts.layers > 0) {
    score += 4;
  }

  if (counts.accessories > 2) {
    score -= 8;
    suggestions.push("You could simplify the accessories so one or two details lead the look.");
  }

  if (items.length > 6) {
    score -= 8;
    suggestions.push("A slightly tighter edit may help the outfit feel cleaner and more cohesive.");
  }

  const unavailableCount = items.filter((item) => item.status !== ClothingItemStatus.AVAILABLE).length;

  if (unavailableCount > 0) {
    score -= unavailableCount * 6;
    suggestions.push("One or more selected pieces are not currently available, so this look may need a practical swap.");
  }

  if (items.some((item) => item.favorite)) {
    score += 4;
  }

  return {
    score: clampScore(score),
    suggestions,
  };
}

function scoreColorHarmony(items: LookReviewWardrobeItem[]) {
  const colors = items
    .map((item) => normalizeText(item.primaryColor))
    .filter(Boolean);
  const distinctColors = [...new Set(colors)];
  const boldColors = distinctColors.filter((color) => !neutralColors.has(color));
  const patternedCount = items.filter(
    (item) => normalizeText(item.pattern) && normalizeText(item.pattern) !== "solid",
  ).length;
  let score = 58;
  const suggestions: string[] = [];

  if (!distinctColors.length) {
    suggestions.push("Adding color notes to your items will make harmony checks more precise over time.");
    return {
      score,
      suggestions,
    };
  }

  if (distinctColors.length <= 2) {
    score += 20;
  } else if (distinctColors.length === 3) {
    score += 10;
  } else {
    score -= 14;
    suggestions.push("Consider narrowing the palette to two or three colors for a more unified look.");
  }

  if (boldColors.length >= 3) {
    score -= 12;
    suggestions.push("Let one accent color lead and keep the rest of the palette more grounded.");
  } else if (boldColors.length === 0) {
    score += 12;
  } else {
    score += 4;
  }

  if (patternedCount >= 2) {
    score -= 10;
    suggestions.push("You could keep one patterned piece as the focal point and let the others stay quieter.");
  }

  return {
    score: clampScore(score),
    suggestions,
  };
}

function scoreOccasionSuitability(items: LookReviewWardrobeItem[], occasion: string | null | undefined) {
  const normalizedOccasion = normalizeText(occasion);

  if (!normalizedOccasion) {
    return {
      score: 60,
      label: "No occasion selected",
      suggestions: ["Choose an occasion if you want a more specific suitability read."],
    };
  }

  const matchingItems = items.filter((item) =>
    item.occasionTags.some((tag) => normalizeText(tag) === normalizedOccasion),
  ).length;
  const ratio = matchingItems / items.length;
  let score = 38 + ratio * 54;
  const suggestions: string[] = [];
  let label = "Moderately aligned";

  if (ratio >= 0.7) {
    label = `Strong for ${occasion}`;
  } else if (ratio >= 0.4) {
    label = `Workable for ${occasion}`;
    suggestions.push(`A stronger ${occasion} signal from one more piece could make the look feel more intentional.`);
  } else {
    label = `Limited support for ${occasion}`;
    score -= 10;
    suggestions.push(`For ${occasion}, consider bringing in at least one piece already tagged for that setting.`);
  }

  return {
    score: clampScore(score),
    label,
    suggestions,
  };
}

function buildSummary(
  styleCoherenceScore: number,
  colorHarmonyScore: number,
  occasionSuitabilityScore: number,
  occasion: string | null | undefined,
) {
  const overall = Math.round((styleCoherenceScore + colorHarmonyScore + occasionSuitabilityScore) / 3);

  if (overall >= 80) {
    return sanitizeConstructiveText(
      occasion
        ? `This combination looks cohesive and should feel well aligned for ${occasion}.`
        : "This combination looks cohesive and well balanced.",
    );
  }

  if (overall >= 62) {
    return sanitizeConstructiveText(
      "This combination has a solid base, and one small refinement could make it feel even more polished.",
    );
  }

  return sanitizeConstructiveText(
    "This combination can work, and a few focused adjustments could make it feel more cohesive.",
  );
}

function buildPhotoNote(photoAnalysis: LookPhotoAnalysisResult | null | undefined) {
  if (!photoAnalysis || photoAnalysis.status === "not_requested") {
    return null;
  }

  if (photoAnalysis.status === "unsupported") {
    return sanitizeConstructiveText(
      "A look photo was attached, but visual analysis is not enabled in this environment yet.",
    );
  }

  return photoAnalysis.notes[0] ? sanitizeConstructiveText(photoAnalysis.notes[0]) : null;
}

export function evaluateLook(input: LookReviewInput): LookReviewResult {
  const style = scoreStyleCoherence(input.items);
  const color = scoreColorHarmony(input.items);
  const occasion = scoreOccasionSuitability(input.items, input.occasion);

  return {
    styleCoherenceScore: style.score,
    colorHarmonyScore: color.score,
    occasionSuitabilityScore: occasion.score,
    occasionSuitabilityLabel: sanitizeConstructiveText(occasion.label),
    summary: buildSummary(style.score, color.score, occasion.score, input.occasion),
    improvementSuggestions: dedupeAndSanitize([
      ...style.suggestions,
      ...color.suggestions,
      ...occasion.suggestions,
    ]).slice(0, 4),
    photoNote: buildPhotoNote(input.photoAnalysis),
  };
}
