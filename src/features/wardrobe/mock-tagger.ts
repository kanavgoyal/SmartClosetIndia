import { ClosetCategory } from "@prisma/client";
import type { ClothingTagSuggestion, ClothingTaggingRequest, ClothingTaggingService } from "@/features/wardrobe/tagging";

const categoryKeywordMatchers: Array<[ClosetCategory, string[]]> = [
  [ClosetCategory.TOP, ["shirt", "tee", "t-shirt", "tshirt", "blouse", "top", "polo", "sweater", "cardigan"]],
  [ClosetCategory.BOTTOM, ["pant", "pants", "trouser", "jean", "jeans", "skirt", "shorts"]],
  [ClosetCategory.OUTERWEAR, ["jacket", "coat", "blazer", "hoodie", "parka", "outerwear"]],
  [ClosetCategory.FOOTWEAR, ["shoe", "shoes", "sneaker", "loafer", "heel", "boot", "sandals"]],
  [ClosetCategory.ACCESSORY, ["bag", "belt", "cap", "hat", "scarf", "watch"]],
  [ClosetCategory.FORMAL, ["suit", "lehenga", "sherwani", "kurta", "formal"]],
  [ClosetCategory.ACTIVEWEAR, ["gym", "active", "running", "yoga", "training", "track"]],
  [ClosetCategory.LOUNGEWEAR, ["pajama", "pyjama", "lounge", "sleep", "robe"]],
];

const colorMatchers: Array<[string, string[]]> = [
  ["Black", ["black", "charcoal", "jet"]],
  ["White", ["white", "ivory", "cream"]],
  ["Blue", ["blue", "navy", "indigo", "denim"]],
  ["Grey", ["grey", "gray", "slate"]],
  ["Brown", ["brown", "tan", "camel", "beige", "stone", "khaki"]],
  ["Green", ["green", "olive", "sage"]],
  ["Red", ["red", "maroon", "burgundy"]],
  ["Pink", ["pink", "rose"]],
  ["Yellow", ["yellow", "mustard"]],
];

const patternMatchers: Array<[string, string[]]> = [
  ["Solid", ["solid", "plain"]],
  ["Striped", ["stripe", "striped"]],
  ["Checked", ["check", "checked", "plaid", "gingham"]],
  ["Printed", ["print", "printed", "graphic"]],
  ["Floral", ["floral"]],
  ["Textured", ["texture", "textured", "knit", "rib"]],
];

function includesAny(haystack: string, keywords: string[]) {
  return keywords.some((keyword) => haystack.includes(keyword));
}

function inferCategory(text: string) {
  return categoryKeywordMatchers.find(([, keywords]) => includesAny(text, keywords))?.[0];
}

function inferColor(text: string) {
  return colorMatchers.find(([, keywords]) => includesAny(text, keywords))?.[0];
}

function inferPattern(text: string) {
  return patternMatchers.find(([, keywords]) => includesAny(text, keywords))?.[0];
}

function inferSeason(text: string) {
  if (includesAny(text, ["wool", "coat", "jacket", "hoodie", "sweater", "winter"])) {
    return "Winter" as const;
  }

  if (includesAny(text, ["linen", "shorts", "summer", "breeze", "lightweight"])) {
    return "Summer" as const;
  }

  if (includesAny(text, ["rain", "monsoon", "waterproof"])) {
    return "Monsoon" as const;
  }

  return "All season" as const;
}

function inferOccasion(text: string, category?: ClosetCategory) {
  if (includesAny(text, ["office", "oxford", "blazer", "trouser", "formal"])) {
    return "Office" as const;
  }

  if (includesAny(text, ["party", "evening", "heel", "gown"])) {
    return "Evening" as const;
  }

  if (includesAny(text, ["gym", "running", "training", "active"])) {
    return "Workout" as const;
  }

  if (includesAny(text, ["travel", "trip", "airport"])) {
    return "Travel" as const;
  }

  if (category === ClosetCategory.FORMAL) {
    return "Event" as const;
  }

  return "Everyday" as const;
}

function buildText(input: ClothingTaggingRequest) {
  return [input.image.filename, input.image.url, input.image.storageKey]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export class DeterministicMockClothingTagger implements ClothingTaggingService {
  async suggestTags(input: ClothingTaggingRequest): Promise<ClothingTagSuggestion> {
    const text = buildText(input);
    const category = inferCategory(text);
    const color = inferColor(text);
    const pattern = inferPattern(text);
    const season = inferSeason(text);
    const occasion = inferOccasion(text, category);
    const matchedSignals = [category, color, pattern].filter(Boolean).length;

    return {
      category,
      color,
      pattern,
      season,
      occasion,
      provider: "mock",
      confidence: matchedSignals >= 2 ? "medium" : "low",
      summary:
        matchedSignals >= 1
          ? "Heuristic suggestion based on image filename and upload metadata. Confirm before saving."
          : "Low-confidence fallback suggestion based on upload metadata. Review manually before saving.",
    };
  }
}
