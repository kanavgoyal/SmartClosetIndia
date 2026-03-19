import { db } from "@/lib/db";
import type { LookReviewSavedOutfit, LookReviewWardrobeItem } from "@/features/outfit-review/types";

export async function getLookReviewData(userId: string): Promise<{
  wardrobeItems: LookReviewWardrobeItem[];
  savedOutfits: LookReviewSavedOutfit[];
  aiImageAnalysisConsent: boolean;
}> {
  const [user, wardrobeItems, outfits] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        preferences: {
          select: {
            aiImageAnalysisConsent: true,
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
        occasionTags: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
        attributes: {
          select: {
            pattern: true,
          },
        },
      },
    }),
    db.outfit.findMany({
      where: { userId },
      orderBy: [{ isFavorite: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        name: true,
        occasion: true,
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            clothingItemId: true,
          },
        },
      },
    }),
  ]);

  return {
    aiImageAnalysisConsent: user?.preferences?.aiImageAnalysisConsent ?? false,
    wardrobeItems: wardrobeItems.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      status: item.status,
      brand: item.brand,
      primaryColor: item.primaryColor,
      pattern: item.attributes?.pattern ?? null,
      favorite: item.favorite,
      occasionTags: item.occasionTags,
      imageUrl: item.images[0]?.url ?? null,
    })),
    savedOutfits: outfits.map((outfit) => ({
      id: outfit.id,
      name: outfit.name,
      occasion: outfit.occasion,
      itemIds: outfit.items.map((item) => item.clothingItemId),
    })),
  };
}
