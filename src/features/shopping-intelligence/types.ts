import type {
  ClosetCategory,
  RecommendationSignal,
  WishlistPriority,
  WishlistStatus,
} from "@prisma/client";

export type ShoppingWardrobeItem = {
  id: string;
  name: string;
  category: ClosetCategory;
  subcategory?: string | null;
  brand?: string | null;
  primaryColor?: string | null;
  favorite: boolean;
  wearCount: number;
  status: string;
  seasonTags: string[];
  occasionTags: string[];
};

export type ShoppingOutfit = {
  id: string;
  occasion?: string | null;
  items: Array<{
    clothingItemId: string;
    category: ClosetCategory;
  }>;
};

export type ShoppingWishlistCandidate = {
  id?: string;
  name: string;
  brand?: string | null;
  category?: ClosetCategory | null;
  primaryColor?: string | null;
  seasonTags?: string[];
  occasionTags?: string[];
  targetPrice?: number | null;
  notes?: string | null;
};

export type ShoppingProfileSignals = {
  stylePreferences: string[];
  commonUseCases: string[];
  wardrobeGoals: string[];
  fitPreferences: string[];
  city?: string | null;
};

export type ShoppingIntelligenceRequest = {
  wardrobeItems: ShoppingWardrobeItem[];
  outfits: ShoppingOutfit[];
  profile: ShoppingProfileSignals;
  wishlistCandidates?: ShoppingWishlistCandidate[];
};

export type WardrobeGap = {
  category: ClosetCategory;
  severity: "high" | "medium";
  title: string;
  reason: string;
};

export type DuplicateWarning = {
  level: "high" | "medium";
  reason: string;
  conflictingItemIds: string[];
};

export type CompatibilityAnalysis = {
  score: number;
  createsCombinations: number;
  reasons: string[];
};

export type BuyWithPurposeRecommendation = {
  category: ClosetCategory;
  title: string;
  reason: string;
  estimatedCombinations: number;
};

export type WishlistInsight = {
  wishlistItemId?: string;
  candidateName: string;
  duplicateWarning: DuplicateWarning | null;
  compatibility: CompatibilityAnalysis;
};

export type ShoppingIntelligenceResult = {
  gaps: WardrobeGap[];
  duplicateWarnings: WishlistInsight[];
  buyWithPurposeRecommendations: BuyWithPurposeRecommendation[];
};

export type ShoppingDashboardData = {
  wardrobeItemCount: number;
  intelligence: ShoppingIntelligenceResult;
  wishlistItems: WishlistItemRecord[];
};

export type WishlistItemRecord = {
  id: string;
  name: string;
  brand: string | null;
  category: ClosetCategory | null;
  targetPrice: number | null;
  currentPrice: number | null;
  productUrl: string | null;
  notes: string | null;
  priority: WishlistPriority;
  status: WishlistStatus;
  latestFeedbackSignal: RecommendationSignal | null;
  createdAt: Date;
  updatedAt: Date;
};
