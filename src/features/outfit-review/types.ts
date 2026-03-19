import type { ClosetCategory, ClothingItemStatus } from "@prisma/client";

export type LookReviewWardrobeItem = {
  id: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  brand: string | null;
  primaryColor: string | null;
  pattern: string | null;
  favorite: boolean;
  occasionTags: string[];
  imageUrl: string | null;
};

export type LookReviewSavedOutfit = {
  id: string;
  name: string;
  occasion: string | null;
  itemIds: string[];
};

export type LookPhotoMetadata = {
  filename: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  sizeBytes: number;
};

export type LookPhotoAnalysisResult = {
  status: "not_requested" | "unsupported" | "analyzed";
  notes: string[];
  provider: string;
};

export type LookPhotoAnalysisProvider = {
  name: string;
  analyzeLookPhoto(input: { photo: LookPhotoMetadata }): Promise<LookPhotoAnalysisResult>;
};

export type LookReviewInput = {
  occasion?: string | null;
  items: LookReviewWardrobeItem[];
  photoAnalysis?: LookPhotoAnalysisResult | null;
};

export type LookReviewResult = {
  styleCoherenceScore: number;
  colorHarmonyScore: number;
  occasionSuitabilityScore: number;
  occasionSuitabilityLabel: string;
  summary: string;
  improvementSuggestions: string[];
  photoNote: string | null;
};
