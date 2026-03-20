import { db } from "@/lib/db";
import type { OutfitSummary, OutfitWardrobeItem } from "@/features/outfits/types";

function mapOutfit(item: {
  id: string;
  name: string;
  occasion: string | null;
  notes: string | null;
  isFavorite: boolean;
  wornAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    clothingItemId: string;
    role: "CORE" | "LAYER" | "ACCESSORY" | "FOOTWEAR";
    clothingItem: {
      name: string;
      category:
        | "TOP"
        | "BOTTOM"
        | "OUTERWEAR"
        | "FOOTWEAR"
        | "ACCESSORY"
        | "FORMAL"
        | "ACTIVEWEAR"
        | "LOUNGEWEAR"
        | "OTHER";
      status:
        | "AVAILABLE"
        | "IN_LAUNDRY"
        | "IN_DRY_CLEAN"
        | "IN_IRONING"
        | "IN_ALTERATION"
        | "IN_STORAGE"
        | "PACKED"
        | "DAMAGED"
        | "LENT_OUT"
        | "RETIRED";
      brand: string | null;
      primaryColor: string | null;
      images: Array<{ url: string }>;
    };
  }>;
}): OutfitSummary {
  return {
    id: item.id,
    name: item.name,
    occasion: item.occasion,
    notes: item.notes,
    isFavorite: item.isFavorite,
    wornAt: item.wornAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    items: item.items.map((outfitItem) => ({
      id: outfitItem.id,
      clothingItemId: outfitItem.clothingItemId,
      name: outfitItem.clothingItem.name,
      category: outfitItem.clothingItem.category,
      status: outfitItem.clothingItem.status,
      role: outfitItem.role,
      brand: outfitItem.clothingItem.brand,
      primaryColor: outfitItem.clothingItem.primaryColor,
      imageUrl: outfitItem.clothingItem.images[0]?.url ?? null,
    })),
  };
}

function mapWardrobeItem(item: {
  id: string;
  name: string;
  category:
    | "TOP"
    | "BOTTOM"
    | "OUTERWEAR"
    | "FOOTWEAR"
    | "ACCESSORY"
    | "FORMAL"
    | "ACTIVEWEAR"
    | "LOUNGEWEAR"
    | "OTHER";
  status:
    | "AVAILABLE"
    | "IN_LAUNDRY"
    | "IN_DRY_CLEAN"
    | "IN_IRONING"
    | "IN_ALTERATION"
    | "IN_STORAGE"
    | "PACKED"
    | "DAMAGED"
    | "LENT_OUT"
    | "RETIRED";
  brand: string | null;
  primaryColor: string | null;
  favorite: boolean;
  images: Array<{ url: string }>;
}): OutfitWardrobeItem {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    status: item.status,
    brand: item.brand,
    primaryColor: item.primaryColor,
    favorite: item.favorite,
    imageUrl: item.images[0]?.url ?? null,
  };
}

export async function getOutfitBuilderData(
  userId: string,
): Promise<{ outfits: OutfitSummary[]; wardrobeItems: OutfitWardrobeItem[] }> {
  const [outfits, wardrobeItems] = await Promise.all([
    db.outfit.findMany({
      where: { userId },
      orderBy: [{ isFavorite: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        name: true,
        occasion: true,
        notes: true,
        isFavorite: true,
        wornAt: true,
        createdAt: true,
        updatedAt: true,
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            clothingItemId: true,
            role: true,
            clothingItem: {
              select: {
                name: true,
                category: true,
                status: true,
                brand: true,
                primaryColor: true,
                images: {
                  orderBy: { sortOrder: "asc" },
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
      },
    }),
    db.clothingItem.findMany({
      where: { userId },
      orderBy: [{ favorite: "desc" }, { category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        category: true,
        status: true,
        brand: true,
        primaryColor: true,
        favorite: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    }),
  ]);

  return {
    outfits: outfits.map(mapOutfit),
    wardrobeItems: wardrobeItems.map(mapWardrobeItem),
  };
}

export async function getOutfitDetailData(
  userId: string,
  outfitId: string,
): Promise<{ outfit: OutfitSummary | null; wardrobeItems: OutfitWardrobeItem[] }> {
  const [outfit, wardrobeItems] = await Promise.all([
    db.outfit.findFirst({
      where: { id: outfitId, userId },
      select: {
        id: true,
        name: true,
        occasion: true,
        notes: true,
        isFavorite: true,
        wornAt: true,
        createdAt: true,
        updatedAt: true,
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            clothingItemId: true,
            role: true,
            clothingItem: {
              select: {
                name: true,
                category: true,
                status: true,
                brand: true,
                primaryColor: true,
                images: {
                  orderBy: { sortOrder: "asc" },
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
      },
    }),
    db.clothingItem.findMany({
      where: { userId },
      orderBy: [{ favorite: "desc" }, { category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        category: true,
        status: true,
        brand: true,
        primaryColor: true,
        favorite: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    }),
  ]);

  return {
    outfit: outfit ? mapOutfit(outfit) : null,
    wardrobeItems: wardrobeItems.map(mapWardrobeItem),
  };
}
