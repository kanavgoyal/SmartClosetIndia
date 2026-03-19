import type { ClosetCategory, ClothingItemStatus, TripStatus, TripType } from "@prisma/client";

export type PackingWardrobeItem = {
  id: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  brand: string | null;
  favorite: boolean;
  wearCount: number;
  seasonTags: string[];
  occasionTags: string[];
  imageUrl: string | null;
};

export type PackingOutfit = {
  id: string;
  occasion: string | null;
  items: Array<{
    clothingItemId: string;
    category: ClosetCategory;
  }>;
};

export type PackingTripRequest = {
  title: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  tripType: TripType;
  occasionMix: string[];
  notes?: string;
  weatherSummary?: string;
};

export type GeneratedPackingItem = {
  name: string;
  quantity: number;
  recommended: boolean;
  clothingItemId: string | null;
  notes?: string;
  reason: string;
};

export type PackingGap = {
  category: ClosetCategory | "GENERAL";
  title: string;
  reason: string;
  missingQuantity: number;
};

export type ExcludedPackingItem = {
  id: string;
  name: string;
  status: ClothingItemStatus;
  reason: string;
};

export type PackingPlanResult = {
  items: GeneratedPackingItem[];
  missingItems: PackingGap[];
  excludedItems: ExcludedPackingItem[];
  reasons: string[];
};

export type TripSummary = {
  id: string;
  title: string;
  destination: string | null;
  startDate: Date | null;
  endDate: Date | null;
  tripType: TripType;
  occasionMix: string[];
  status: TripStatus;
  notes: string | null;
  weatherSummary: string | null;
  createdAt: Date;
  updatedAt: Date;
  itemCount: number;
  packedCount: number;
};

export type TripPackingListItem = {
  id: string;
  name: string;
  quantity: number;
  packed: boolean;
  recommended: boolean;
  notes: string | null;
  clothingItemId: string | null;
  category: ClosetCategory | null;
  status: ClothingItemStatus | null;
  imageUrl: string | null;
};

export type TripDetailData = {
  trip: TripSummary | null;
  packingItems: TripPackingListItem[];
  missingItems: PackingGap[];
  excludedItems: ExcludedPackingItem[];
  reasons: string[];
};
