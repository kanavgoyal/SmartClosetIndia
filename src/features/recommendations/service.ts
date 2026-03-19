import { ClothingItemStatus } from "@prisma/client";
import { isClothingItemAvailableForRecommendation } from "@/features/wardrobe/status";

type RecommendationContextInput = {
  stylePreferences: string[];
  commonUseCases: string[];
  wardrobeGoals: string[];
  fitPreferences: string[];
  recentFeedbackReasons: string[];
};

export function buildRecommendationContext(input: RecommendationContextInput) {
  return {
    anchors: [...new Set([...input.stylePreferences, ...input.fitPreferences])],
    useCases: [...new Set(input.commonUseCases)],
    goals: [...new Set(input.wardrobeGoals)],
    frictionPoints: [...new Set(input.recentFeedbackReasons.filter(Boolean))],
  };
}

export function filterRecommendationEligibleItems<T extends { status: ClothingItemStatus }>(items: T[]) {
  return items.filter((item) => isClothingItemAvailableForRecommendation(item.status));
}
