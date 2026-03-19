"use server";

import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getWeatherService } from "@/lib/weather";
import { generatePackingPlan } from "@/features/packing/engine";
import {
  addManualTripPackingItemSchema,
  createTripSchema,
  deleteTripPackingItemSchema,
  normalizeCreateTripValues,
  regenerateTripPackingSchema,
  updateTripPackingItemSchema,
  updateTripStatusSchema,
  type AddManualTripPackingItemValues,
  type CreateTripValues,
  type DeleteTripPackingItemValues,
  type RegenerateTripPackingValues,
  type UpdateTripPackingItemValues,
  type UpdateTripStatusValues,
} from "@/features/packing/schemas";

const packingRoute = "/dashboard/packing";

function revalidatePackingPaths(tripId?: string) {
  revalidatePath(packingRoute);

  if (tripId) {
    revalidatePath(`${packingRoute}/${tripId}`);
  }
}

async function getTripPlanSource(userId: string, tripId: string) {
  const [trip, wardrobeItems, outfits] = await Promise.all([
    db.trip.findFirst({
      where: { id: tripId, userId },
      select: {
        id: true,
        title: true,
        destination: true,
        startDate: true,
        endDate: true,
        tripType: true,
        occasionMix: true,
        notes: true,
      },
    }),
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
          select: { url: true },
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

  return { trip, wardrobeItems, outfits };
}

async function resolveWeatherSummary(destination: string) {
  const weather = await getWeatherService().getCurrentWeather({ city: destination });

  if (!weather.weather) {
    return "Weather unavailable";
  }

  return weather.weather.temperatureC == null
    ? `${weather.weather.city} weather unavailable`
    : `${weather.weather.city}: ${weather.weather.temperatureC}C / ${weather.weather.condition}${
        weather.weather.precipitation ? " / rain-aware" : ""
      }`;
}

function buildPackingItemsCreateInput(
  plan: ReturnType<typeof generatePackingPlan>,
) {
  return [
    ...plan.items.map((item) => ({
      clothingItemId: item.clothingItemId,
      name: item.name,
      quantity: item.quantity,
      packed: false,
      recommended: true,
      notes: item.reason,
    })),
    ...plan.missingItems.map((gap) => ({
      clothingItemId: null,
      name: gap.title,
      quantity: gap.missingQuantity,
      packed: false,
      recommended: true,
      notes: gap.reason,
    })),
  ];
}

export async function createTripAction(values: CreateTripValues): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = createTripSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeCreateTripValues(parsed.data);
  const weatherSummary = await resolveWeatherSummary(normalized.destination);

  const wardrobeItems = await db.clothingItem.findMany({
    where: { userId: user.id },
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
        select: { url: true },
      },
    },
  });

  const outfits = await db.outfit.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      occasion: true,
      items: {
        select: {
          clothingItemId: true,
          clothingItem: {
            select: { category: true },
          },
        },
      },
    },
  });

  const plan = generatePackingPlan({
    trip: {
      ...normalized,
      weatherSummary,
    },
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

  const trip = await db.trip.create({
    data: {
      userId: user.id,
      title: normalized.title,
      destination: normalized.destination,
      startDate: normalized.startDate,
      endDate: normalized.endDate,
      tripType: normalized.tripType,
      occasionMix: normalized.occasionMix,
      status: "READY",
      notes: normalized.notes ?? null,
      weatherSummary,
      packingItems: {
        create: buildPackingItemsCreateInput(plan),
      },
    },
  });

  revalidatePackingPaths(trip.id);
  return successResult("Trip plan created.");
}

export async function regenerateTripPackingAction(
  values: RegenerateTripPackingValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = regenerateTripPackingSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const source = await getTripPlanSource(user.id, parsed.data.tripId);

  if (!source.trip || !source.trip.startDate || !source.trip.endDate || !source.trip.destination) {
    return errorResult("This trip could not be regenerated.");
  }

  const weatherSummary = await resolveWeatherSummary(source.trip.destination);
  const plan = generatePackingPlan({
    trip: {
      title: source.trip.title,
      destination: source.trip.destination,
      startDate: source.trip.startDate,
      endDate: source.trip.endDate,
      tripType: source.trip.tripType,
      occasionMix: source.trip.occasionMix,
      notes: source.trip.notes ?? undefined,
      weatherSummary,
    },
    wardrobeItems: source.wardrobeItems.map((item) => ({
      ...item,
      imageUrl: item.images[0]?.url ?? null,
    })),
    outfits: source.outfits.map((outfit) => ({
      id: outfit.id,
      occasion: outfit.occasion,
      items: outfit.items.map((item) => ({
        clothingItemId: item.clothingItemId,
        category: item.clothingItem.category,
      })),
    })),
  });

  await db.$transaction([
    db.tripPackingItem.deleteMany({
      where: {
        tripId: source.trip.id,
      },
    }),
    db.trip.update({
      where: { id: source.trip.id },
      data: {
        weatherSummary,
        packingItems: {
          create: buildPackingItemsCreateInput(plan),
        },
      },
    }),
  ]);

  revalidatePackingPaths(source.trip.id);
  return successResult("Packing list regenerated.");
}

export async function updateTripPackingItemAction(
  values: UpdateTripPackingItemValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = updateTripPackingItemSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const item = await db.tripPackingItem.findFirst({
    where: {
      id: parsed.data.itemId,
      trip: {
        userId: user.id,
      },
    },
    select: {
      id: true,
      tripId: true,
    },
  });

  if (!item) {
    return errorResult("This packing item could not be found.");
  }

  await db.tripPackingItem.update({
    where: { id: item.id },
    data: {
      quantity: parsed.data.quantity,
      packed: parsed.data.packed,
      notes: parsed.data.notes || null,
    },
  });

  revalidatePackingPaths(item.tripId);
  return successResult("Packing item updated.");
}

export async function addManualTripPackingItemAction(
  values: AddManualTripPackingItemValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = addManualTripPackingItemSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const trip = await db.trip.findFirst({
    where: {
      id: parsed.data.tripId,
      userId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!trip) {
    return errorResult("This trip could not be found.");
  }

  await db.tripPackingItem.create({
    data: {
      tripId: trip.id,
      name: parsed.data.name.trim(),
      quantity: parsed.data.quantity,
      packed: false,
      recommended: false,
      notes: parsed.data.notes || null,
    },
  });

  revalidatePackingPaths(trip.id);
  return successResult("Custom packing item added.");
}

export async function deleteTripPackingItemAction(
  values: DeleteTripPackingItemValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = deleteTripPackingItemSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const item = await db.tripPackingItem.findFirst({
    where: {
      id: parsed.data.itemId,
      trip: {
        userId: user.id,
      },
    },
    select: {
      id: true,
      tripId: true,
    },
  });

  if (!item) {
    return errorResult("This packing item could not be found.");
  }

  await db.tripPackingItem.delete({
    where: { id: item.id },
  });

  revalidatePackingPaths(item.tripId);
  return successResult("Packing item removed.");
}

export async function updateTripStatusAction(values: UpdateTripStatusValues): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = updateTripStatusSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const trip = await db.trip.findFirst({
    where: {
      id: parsed.data.tripId,
      userId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!trip) {
    return errorResult("This trip could not be found.");
  }

  await db.trip.update({
    where: { id: trip.id },
    data: {
      status: parsed.data.status,
    },
  });

  revalidatePackingPaths(trip.id);
  return successResult("Trip status updated.");
}
