import type { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import type { RankedRecommendation } from "@/features/recommendations/engine";

export type RecommendationDisplayItem = {
  id: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  brand: string | null;
  primaryColor?: string | null;
  imageUrl: string | null;
};

export type RecommendationDisplay = RankedRecommendation & {
  sourceOutfitId: string | null;
  occasion: string;
  items: RecommendationDisplayItem[];
};

export type WearTodayExperienceData = {
  context: {
    occasion: string;
    season: string;
    weatherSummary: string;
    city: string | null;
  };
  lowData: boolean;
  primaryRecommendation: RecommendationDisplay | null;
  backupRecommendation: RecommendationDisplay | null;
};

export type MorningQuickPickVariant = {
  occasion: string;
  primaryRecommendation: RecommendationDisplay | null;
  backupRecommendation: RecommendationDisplay | null;
  unavailableWarnings: string[];
};

export type MorningQuickPickData = {
  context: {
    season: string;
    weatherSummary: string;
    city: string | null;
  };
  defaultOccasion: string;
  lowData: boolean;
  variants: MorningQuickPickVariant[];
};
