import { TripStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getWeatherService } from "@/lib/weather";
import { generatePackingPlan } from "@/features/packing/engine";
import type {
  TripDetailData,
  TripPackingListItem,
  TripSummary,
  PackingTripRequest,
} from "@/features/packing/types";

function mapTripSummary(trip: {
  id: string;
  title: string;
  destination: string | null;
  startDate: Date | null;
  endDate: Date | null;
  tripType: TripSummary["tripType"];
  occasionMix: string[];
  status: TripStatus;
  notes: string | null;
  weatherSummary: string | null;
  createdAt: Date;
  updatedAt: Date;
  packingItems: Array<{ packed: boolean }>;
}): TripSummary {
  return {
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    tripType: trip.tripType,
    occasionMix: trip.occasionMix,
    status: trip.status,
    notes: trip.notes,
    weatherSummary: trip.weatherSummary,
    createdAt: trip.createdAt,
    updatedAt: trip.updatedAt,
    itemCount: trip.packingItems.length,
    packedCount: trip.packingItems.filter((item) => item.packed).length,
  };
}

function mapTripPackingItem(item: {
  id: string;
  name: string;
  quantity: number;
  packed: boolean;
  recommended: boolean;
  notes: string | null;
  clothingItemId: string | null;
  clothingItem: null | {
    category: TripPackingListItem["category"];
    status: TripPackingListItem["status"];
    images: Array<{ url: string }>;
  };
}): TripPackingListItem {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    packed: item.packed,
    recommended: item.recommended,
    notes: item.notes,
    clothingItemId: item.clothingItemId,
    category: item.clothingItem?.category ?? null,
    status: item.clothingItem?.status ?? null,
    imageUrl: item.clothingItem?.images[0]?.url ?? null,
  };
}

async function buildTripWeatherSummary(destination: string | null, fallbackSummary: string | null) {
  if (!destination) {
    return fallbackSummary;
  }

  const weather = await getWeatherService().getCurrentWeather({
    city: destination,
  });

  if (!weather.weather) {
    return fallbackSummary;
  }

  return weather.weather.temperatureC == null
    ? `${weather.weather.city} weather unavailable`
    : `${weather.weather.city}: ${weather.weather.temperatureC}C / ${weather.weather.condition}${
        weather.weather.precipitation ? " / rain-aware" : ""
      }`;
}

async function buildPlanForTrip(userId: string, trip: PackingTripRequest) {
  const [wardrobeItems, outfits] = await Promise.all([
    db.clothingItem.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        category: true,
        status: true,
        brand: true,
        favorite: true,
        wearCount: true,
        seasonTags: true,
        occasionTags: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: {
            url: true,
          },
        },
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

  return generatePackingPlan({
    trip,
    wardrobeItems: wardrobeItems.map((item) => ({
      ...item,
      imageUrl: item.images[0]?.url ?? null,
    })),
    outfits: outfits.map((outfit) => ({
      id: outfit.id,
      occasion: outfit.occasion,
      items: outfit.items.map((item) => ({
        clothingItemId: item.clothingItemId,
        category: item.clothingItem.category,
      })),
    })),
  });
}

export async function getPackingDashboardData(userId: string): Promise<{
  trips: TripSummary[];
}> {
  const trips = await db.trip.findMany({
    where: { userId },
    orderBy: [{ updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      destination: true,
      startDate: true,
      endDate: true,
      tripType: true,
      occasionMix: true,
      status: true,
      notes: true,
      weatherSummary: true,
      createdAt: true,
      updatedAt: true,
      packingItems: {
        select: {
          packed: true,
        },
      },
    },
  });

  return {
    trips: trips.map(mapTripSummary),
  };
}

export async function getTripDetailData(
  userId: string,
  tripId: string,
): Promise<TripDetailData> {
  const trip = await db.trip.findFirst({
    where: {
      id: tripId,
      userId,
    },
    select: {
      id: true,
      title: true,
      destination: true,
      startDate: true,
      endDate: true,
      tripType: true,
      occasionMix: true,
      status: true,
      notes: true,
      weatherSummary: true,
      createdAt: true,
      updatedAt: true,
      packingItems: {
        orderBy: [{ recommended: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          quantity: true,
          packed: true,
          recommended: true,
          notes: true,
          clothingItemId: true,
          clothingItem: {
            select: {
              category: true,
              status: true,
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
  });

  if (!trip || !trip.startDate || !trip.endDate || !trip.destination) {
    return {
      trip: null,
      packingItems: [],
      missingItems: [],
      excludedItems: [],
      reasons: [],
    };
  }

  const liveWeatherSummary = await buildTripWeatherSummary(trip.destination, trip.weatherSummary);
  const plan = await buildPlanForTrip(userId, {
    title: trip.title,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    tripType: trip.tripType,
    occasionMix: trip.occasionMix,
    notes: trip.notes ?? undefined,
    weatherSummary: liveWeatherSummary ?? undefined,
  });

  return {
    trip: {
      ...mapTripSummary(trip),
      weatherSummary: liveWeatherSummary,
    },
    packingItems: trip.packingItems.map(mapTripPackingItem),
    missingItems: plan.missingItems,
    excludedItems: plan.excludedItems,
    reasons: plan.reasons,
  };
}
