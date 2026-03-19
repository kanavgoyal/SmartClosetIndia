import { db } from "@/lib/db";
import {
  analyzeWishlistCandidate,
  generateShoppingIntelligence,
} from "@/features/shopping-intelligence/engine";
import type {
  ShoppingDashboardData,
  ShoppingIntelligenceRequest,
  ShoppingWishlistCandidate,
  WishlistItemRecord,
} from "@/features/shopping-intelligence/types";

function mapWishlistItem(item: {
  id: string;
  name: string;
  brand: string | null;
  category: WishlistItemRecord["category"];
  targetPrice: PrismaLikeDecimal | null;
  currentPrice: PrismaLikeDecimal | null;
  productUrl: string | null;
  notes: string | null;
  priority: WishlistItemRecord["priority"];
  status: WishlistItemRecord["status"];
  feedback: Array<{
    signal: WishlistItemRecord["latestFeedbackSignal"];
  }>;
  createdAt: Date;
  updatedAt: Date;
}): WishlistItemRecord {
  return {
    id: item.id,
    name: item.name,
    brand: item.brand,
    category: item.category,
    targetPrice: item.targetPrice == null ? null : Number(item.targetPrice),
    currentPrice: item.currentPrice == null ? null : Number(item.currentPrice),
    productUrl: item.productUrl,
    notes: item.notes,
    priority: item.priority,
    status: item.status,
    latestFeedbackSignal: item.feedback[0]?.signal ?? null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

type PrismaLikeDecimal = {
  toNumber?: () => number;
  valueOf: () => unknown;
};

export async function getShoppingIntelligenceData(userId: string): Promise<ShoppingDashboardData> {
  const [user, wardrobeItems, outfits, wishlistItems] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        preferences: {
          select: {
            city: true,
            stylePreferences: true,
            commonUseCases: true,
            wardrobeGoals: true,
          },
        },
        bodyProfile: {
          select: {
            fitPreferences: true,
          },
        },
      },
    }),
    db.clothingItem.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        category: true,
        subcategory: true,
        brand: true,
        primaryColor: true,
        favorite: true,
        wearCount: true,
        status: true,
        seasonTags: true,
        occasionTags: true,
      },
    }),
    db.outfit.findMany({
      where: { userId },
      select: {
        id: true,
        occasion: true,
        items: {
          select: {
            clothingItemId: true,
            clothingItem: {
              select: {
                category: true,
              },
            },
          },
        },
      },
    }),
    db.wishlistItem.findMany({
      where: {
        userId,
        status: "ACTIVE",
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        brand: true,
        category: true,
        targetPrice: true,
        currentPrice: true,
        productUrl: true,
        notes: true,
        priority: true,
        status: true,
        feedback: {
          where: {
            targetType: "WISHLIST_ITEM",
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            signal: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);

  const request: ShoppingIntelligenceRequest = {
    wardrobeItems,
    outfits: outfits.map((outfit) => ({
      id: outfit.id,
      occasion: outfit.occasion,
      items: outfit.items.map((item) => ({
        clothingItemId: item.clothingItemId,
        category: item.clothingItem.category,
      })),
    })),
    profile: {
      stylePreferences: user?.preferences?.stylePreferences ?? [],
      commonUseCases: user?.preferences?.commonUseCases ?? [],
      wardrobeGoals: user?.preferences?.wardrobeGoals ?? [],
      fitPreferences: user?.bodyProfile?.fitPreferences ?? [],
      city: user?.preferences?.city ?? null,
    },
    wishlistCandidates: wishlistItems.map((item) => ({
      id: item.id,
      name: item.name,
      brand: item.brand,
      category: item.category,
      targetPrice: item.targetPrice == null ? null : Number(item.targetPrice),
      notes: item.notes,
    })),
  };

  return {
    wardrobeItemCount: wardrobeItems.length,
    intelligence: generateShoppingIntelligence(request),
    wishlistItems: wishlistItems.map(mapWishlistItem),
  };
}

export async function analyzeCandidateForPurchase(
  userId: string,
  candidate: ShoppingWishlistCandidate,
) {
  const [user, wardrobeItems, outfits] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        preferences: {
          select: {
            city: true,
            stylePreferences: true,
            commonUseCases: true,
            wardrobeGoals: true,
          },
        },
        bodyProfile: {
          select: {
            fitPreferences: true,
          },
        },
      },
    }),
    db.clothingItem.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        category: true,
        subcategory: true,
        brand: true,
        primaryColor: true,
        favorite: true,
        wearCount: true,
        status: true,
        seasonTags: true,
        occasionTags: true,
      },
    }),
    db.outfit.findMany({
      where: { userId },
      select: {
        id: true,
        occasion: true,
        items: {
          select: {
            clothingItemId: true,
            clothingItem: {
              select: {
                category: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return analyzeWishlistCandidate(candidate, {
    wardrobeItems,
    outfits: outfits.map((outfit) => ({
      id: outfit.id,
      occasion: outfit.occasion,
      items: outfit.items.map((item) => ({
        clothingItemId: item.clothingItemId,
        category: item.clothingItem.category,
      })),
    })),
    profile: {
      stylePreferences: user?.preferences?.stylePreferences ?? [],
      commonUseCases: user?.preferences?.commonUseCases ?? [],
      wardrobeGoals: user?.preferences?.wardrobeGoals ?? [],
      fitPreferences: user?.bodyProfile?.fitPreferences ?? [],
      city: user?.preferences?.city ?? null,
    },
  });
}
