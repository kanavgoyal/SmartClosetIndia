import type { ClosetCategory, ClothingItemStatus, OutfitItemRole } from "@prisma/client";

export type OutfitWardrobeItem = {
  id: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  brand: string | null;
  primaryColor: string | null;
  favorite: boolean;
  imageUrl: string | null;
};

export type OutfitSummaryItem = {
  id: string;
  clothingItemId: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  role: OutfitItemRole;
  brand: string | null;
  primaryColor?: string | null;
  imageUrl: string | null;
};

export type OutfitSummary = {
  id: string;
  name: string;
  occasion: string | null;
  notes: string | null;
  isFavorite: boolean;
  wornAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: OutfitSummaryItem[];
};
