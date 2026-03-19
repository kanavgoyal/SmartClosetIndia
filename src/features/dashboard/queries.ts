import { ClothingItemStatus, TripStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getOnboardingProfile } from "@/features/auth/queries";
import { getLaundryDashboardData } from "@/features/laundry/queries";
import { getPackingDashboardData } from "@/features/packing/queries";
import { getMorningQuickPickData } from "@/features/recommendations/queries";
import { getShoppingIntelligenceData } from "@/features/shopping-intelligence/queries";

export type HomeDashboardData = {
  profile: {
    name: string | null;
    city: string | null;
  } | null;
  weatherSummary: string;
  recommendation: {
    title: string;
    occasion: string;
    confidenceScore: number;
    reasons: string[];
    itemCount: number;
    sourceLabel: string;
    backupTitle: string | null;
  } | null;
  wardrobeStats: {
    totalItems: number;
    availableItems: number;
    favoriteItems: number;
    zoneCount: number;
  };
  laundry: {
    activeBatchCount: number;
    delayedBatchCount: number;
    activeItemCount: number;
  };
  savedOutfits: {
    totalCount: number;
    favoritesCount: number;
    items: Array<{
      id: string;
      name: string;
      occasion: string | null;
      isFavorite: boolean;
      wornAt: Date | null;
      itemCount: number;
    }>;
  };
  underusedItems: Array<{
    id: string;
    name: string;
    category: string;
    wearCount: number;
    status: ClothingItemStatus;
    imageUrl: string | null;
  }>;
  shopping: {
    gapCount: number;
    gaps: Array<{
      category: string;
      title: string;
      severity: "high" | "medium";
      reason: string;
    }>;
  };
  packing: {
    activeTripCount: number;
    nextTrip: {
      id: string;
      title: string;
      destination: string | null;
      startDate: Date | null;
      endDate: Date | null;
      itemCount: number;
      packedCount: number;
    } | null;
  };
};

export async function getHomeDashboardData(userId: string): Promise<HomeDashboardData> {
  const [
    profile,
    quickPickData,
    shoppingData,
    laundryData,
    packingData,
    wardrobeStats,
    outfitSummary,
    outfitCount,
    favoriteOutfitCount,
    underusedItems,
  ] = await Promise.all([
    getOnboardingProfile(userId),
    getMorningQuickPickData(userId),
    getShoppingIntelligenceData(userId),
    getLaundryDashboardData(userId),
    getPackingDashboardData(userId),
    db.user.findUnique({
      where: { id: userId },
      select: {
        _count: {
          select: {
            clothingItems: true,
            closetZones: true,
          },
        },
        clothingItems: {
          select: {
            status: true,
            favorite: true,
          },
        },
      },
    }),
    db.outfit.findMany({
      where: { userId },
      orderBy: [{ isFavorite: "desc" }, { updatedAt: "desc" }],
      take: 4,
      select: {
        id: true,
        name: true,
        occasion: true,
        isFavorite: true,
        wornAt: true,
        _count: {
          select: {
            items: true,
          },
        },
      },
    }),
    db.outfit.count({
      where: { userId },
    }),
    db.outfit.count({
      where: {
        userId,
        isFavorite: true,
      },
    }),
    db.clothingItem.findMany({
      where: {
        userId,
        status: {
          not: ClothingItemStatus.RETIRED,
        },
      },
      orderBy: [{ wearCount: "asc" }, { favorite: "desc" }, { updatedAt: "desc" }],
      take: 4,
      select: {
        id: true,
        name: true,
        category: true,
        wearCount: true,
        status: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: {
            url: true,
          },
        },
      },
    }),
  ]);

  const defaultVariant =
    quickPickData.variants.find((variant) => variant.occasion === quickPickData.defaultOccasion) ??
    quickPickData.variants[0] ??
    null;
  const primaryRecommendation = defaultVariant?.primaryRecommendation ?? null;
  const activeLaundryBatches = laundryData.batches.filter(
    (batch) =>
      batch.status !== "RETURNED" &&
      batch.status !== "CANCELLED",
  );
  const activeTrips = packingData.trips.filter(
    (trip) => trip.status !== TripStatus.ARCHIVED,
  );
  const nextTrip =
    [...activeTrips]
      .sort((left, right) => {
        const leftTime = left.startDate?.getTime() ?? Number.POSITIVE_INFINITY;
        const rightTime = right.startDate?.getTime() ?? Number.POSITIVE_INFINITY;
        return leftTime - rightTime;
      })[0] ?? null;

  return {
    profile: profile
      ? {
          name: profile.name,
          city: profile.city,
        }
      : null,
    weatherSummary: quickPickData.context.weatherSummary,
    recommendation: primaryRecommendation
      ? {
          title: primaryRecommendation.name,
          occasion: defaultVariant?.occasion ?? quickPickData.defaultOccasion,
          confidenceScore: primaryRecommendation.confidenceScore,
          reasons: primaryRecommendation.reasons.slice(0, 3),
          itemCount: primaryRecommendation.items.length,
          sourceLabel:
            primaryRecommendation.source === "saved_outfit" ? "Saved outfit" : "Generated",
          backupTitle: defaultVariant?.backupRecommendation?.name ?? null,
        }
      : null,
    wardrobeStats: {
      totalItems: wardrobeStats?._count.clothingItems ?? 0,
      availableItems:
        wardrobeStats?.clothingItems.filter((item) => item.status === ClothingItemStatus.AVAILABLE)
          .length ?? 0,
      favoriteItems:
        wardrobeStats?.clothingItems.filter((item) => item.favorite).length ?? 0,
      zoneCount: wardrobeStats?._count.closetZones ?? 0,
    },
    laundry: {
      activeBatchCount: activeLaundryBatches.length,
      delayedBatchCount: activeLaundryBatches.filter((batch) => batch.delayed).length,
      activeItemCount: activeLaundryBatches.reduce((sum, batch) => sum + batch.itemCount, 0),
    },
    savedOutfits: {
      totalCount: outfitCount,
      favoritesCount: favoriteOutfitCount,
      items: outfitSummary.map((outfit) => ({
        id: outfit.id,
        name: outfit.name,
        occasion: outfit.occasion,
        isFavorite: outfit.isFavorite,
        wornAt: outfit.wornAt,
        itemCount: outfit._count.items,
      })),
    },
    underusedItems: underusedItems.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      wearCount: item.wearCount,
      status: item.status,
      imageUrl: item.images[0]?.url ?? null,
    })),
    shopping: {
      gapCount: shoppingData.intelligence.gaps.length,
      gaps: shoppingData.intelligence.gaps.slice(0, 3),
    },
    packing: {
      activeTripCount: activeTrips.length,
      nextTrip: nextTrip
        ? {
            id: nextTrip.id,
            title: nextTrip.title,
            destination: nextTrip.destination,
            startDate: nextTrip.startDate,
            endDate: nextTrip.endDate,
            itemCount: nextTrip.itemCount,
            packedCount: nextTrip.packedCount,
          }
        : null,
    },
  };
}
