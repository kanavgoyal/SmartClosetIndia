import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getWeatherService } from "@/lib/weather";
import { commonUseCaseOptions } from "@/features/auth/constants";
import {
  recommendOutfits,
  type RankedRecommendation,
  type RecommendationRequest,
  type RecommendationWardrobeItem,
} from "@/features/recommendations/engine";
import type {
  MorningQuickPickData,
  MorningQuickPickVariant,
  RecommendationDisplay,
  RecommendationDisplayItem,
  WearTodayExperienceData,
} from "@/features/recommendations/types";

type RecommendationCandidateRecord = {
  id: string;
  name: string;
  occasion: string | null;
  isFavorite: boolean;
  wornAt: Date | null;
  items: RecommendationWardrobeItem[];
  source: "saved_outfit" | "generated";
};

type RecommendationSourceData = {
  user: {
    preferences: {
      city: string | null;
      stylePreferences: string[];
      commonUseCases: string[];
      wardrobeGoals: string[];
    } | null;
    bodyProfile: {
      fitPreferences: string[];
    } | null;
  } | null;
  wardrobeItems: Array<RecommendationWardrobeItem & RecommendationDisplayItem>;
  candidates: RecommendationCandidateRecord[];
  itemMap: Map<string, RecommendationDisplayItem>;
};

function inferSeasonForToday(today = new Date()) {
  const month = today.getMonth() + 1;

  if (month >= 3 && month <= 6) {
    return "Summer";
  }

  if (month >= 7 && month <= 9) {
    return "Monsoon";
  }

  if (month >= 10 && month <= 11) {
    return "Autumn";
  }

  return "Winter";
}

function deriveOccasion(commonUseCases: string[]) {
  const normalizedUseCases = commonUseCases.filter((value) =>
    commonUseCaseOptions.includes(value as never),
  );
  const firstUseCase = normalizedUseCases[0];

  switch (firstUseCase) {
    case "Office days":
      return "Office";
    case "Travel":
      return "Travel";
    case "Fitness":
      return "Workout";
    case "Events":
    case "Family functions":
      return "Event";
    case "Date nights":
      return "Evening";
    default:
      return "Everyday";
  }
}

function deriveQuickOccasionOptions(commonUseCases: string[]) {
  const primaryOccasion = deriveOccasion(commonUseCases);
  const fallbackOccasions = ["Everyday", "Office", "Event", "Travel", "Workout"];
  const options = [primaryOccasion, ...fallbackOccasions];

  return options.filter((occasion, index) => options.indexOf(occasion) === index).slice(0, 4);
}

function getWeatherSummary(
  weather: {
    temperatureC: number | null;
    condition: string;
    precipitation: boolean;
  },
  degraded: boolean,
) {
  return weather.temperatureC == null
    ? "Weather unavailable"
    : `${weather.temperatureC}C / ${weather.condition}${weather.precipitation ? " / rain-aware" : ""}${
        degraded ? " / fallback" : ""
      }`;
}

function buildUnavailableWarnings(items: RecommendationDisplayItem[]) {
  const unavailableCounts = items.reduce<Record<string, number>>((counts, item) => {
    if (item.status === ClothingItemStatus.AVAILABLE) {
      return counts;
    }

    counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  }, {});

  return Object.entries(unavailableCounts).map(([status, count]) => {
    const label = status.replaceAll("_", " ").toLowerCase();
    return `${count} item${count === 1 ? "" : "s"} ${count === 1 ? "is" : "are"} currently ${label} and excluded from quick pick.`;
  });
}

function buildQuickPickVariant(
  occasion: string,
  result: ReturnType<typeof recommendOutfits>,
  candidates: RecommendationCandidateRecord[],
  itemMap: Map<string, RecommendationDisplayItem>,
  unavailableWarnings: string[],
): MorningQuickPickVariant {
  return {
    occasion,
    primaryRecommendation: buildDisplayCandidate(
      result.primaryRecommendation,
      candidates,
      itemMap,
      occasion,
    ),
    backupRecommendation: buildDisplayCandidate(
      result.backupRecommendation,
      candidates,
      itemMap,
      occasion,
    ),
    unavailableWarnings,
  };
}

function mapWardrobeItem(item: {
  id: string;
  name: string;
  category: ClosetCategory;
  status: ClothingItemStatus;
  favorite: boolean;
  wearCount: number;
  occasionTags: string[];
  seasonTags: string[];
  brand: string | null;
  primaryColor: string | null;
  images: Array<{ url: string }>;
}): RecommendationWardrobeItem & RecommendationDisplayItem {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    status: item.status,
    favorite: item.favorite,
    wearCount: item.wearCount,
    occasionTags: item.occasionTags,
    seasonTags: item.seasonTags,
    brand: item.brand,
    primaryColor: item.primaryColor,
    imageUrl: item.images[0]?.url ?? null,
  };
}

function buildDisplayCandidate(
  ranked: RankedRecommendation | null,
  candidates: RecommendationCandidateRecord[],
  itemMap: Map<string, RecommendationDisplayItem>,
  occasion: string,
): RecommendationDisplay | null {
  if (!ranked) {
    return null;
  }

  const sourceCandidate =
    candidates.find((candidate) => candidate.id === ranked.candidateId) ?? null;

  return {
    ...ranked,
    sourceOutfitId: ranked.source === "saved_outfit" ? ranked.candidateId : null,
    occasion,
    items: ranked.itemIds
      .map((itemId) => itemMap.get(itemId))
      .filter((item): item is RecommendationDisplayItem => Boolean(item)),
    name: sourceCandidate?.name ?? ranked.name,
  };
}

async function loadRecommendationSourceData(
  userId: string,
): Promise<RecommendationSourceData> {
  const [user, wardrobeItems, savedOutfits] = await Promise.all([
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
      orderBy: [{ favorite: "desc" }, { wearCount: "asc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        name: true,
        category: true,
        status: true,
        favorite: true,
        wearCount: true,
        occasionTags: true,
        seasonTags: true,
        brand: true,
        primaryColor: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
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
        isFavorite: true,
        wornAt: true,
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            clothingItem: {
              select: {
                id: true,
                name: true,
                category: true,
                status: true,
                favorite: true,
                wearCount: true,
                occasionTags: true,
                seasonTags: true,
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
  ]);

  const mappedWardrobeItems = wardrobeItems.map(mapWardrobeItem);
  const itemMap = new Map(mappedWardrobeItems.map((item) => [item.id, item]));
  const candidates: RecommendationCandidateRecord[] = savedOutfits.map((outfit) => ({
    id: outfit.id,
    name: outfit.name,
    occasion: outfit.occasion,
    isFavorite: outfit.isFavorite,
    wornAt: outfit.wornAt,
    source: "saved_outfit" as const,
    items: outfit.items.map((item) => mapWardrobeItem(item.clothingItem)),
  }));

  return {
    user,
    wardrobeItems: mappedWardrobeItems,
    candidates,
    itemMap,
  };
}

function buildSavedOutfitInputs(candidates: RecommendationCandidateRecord[]) {
  return candidates.map((candidate) => ({
    id: candidate.id,
    name: candidate.name,
    occasion: candidate.occasion,
    isFavorite: candidate.isFavorite,
    wornAt: candidate.wornAt,
    items: candidate.items,
  }));
}

async function resolveRecommendationWeather(city: string | null | undefined) {
  const weatherResult = city
    ? await getWeatherService().getCurrentWeather({
        city,
      })
    : { weather: null, degraded: true, reason: "unavailable" as const };

  const weather = weatherResult.weather ?? {
    city: city ?? "Unknown",
    temperatureC: null,
    condition: "unavailable",
    precipitation: false,
    fetchedAt: new Date(),
    provider: "none",
    stale: true,
  };

  return {
    weatherResult,
    weather,
  };
}

export async function getWearTodayExperienceData(
  userId: string,
): Promise<WearTodayExperienceData> {
  const { user, wardrobeItems, candidates, itemMap } = await loadRecommendationSourceData(userId);
  const season = inferSeasonForToday();
  const occasion = deriveOccasion(user?.preferences?.commonUseCases ?? []);
  const { weatherResult, weather } = await resolveRecommendationWeather(user?.preferences?.city);

  const request: RecommendationRequest = {
    occasion,
    season,
    weather,
    stylePreferences: user?.preferences?.stylePreferences ?? [],
    commonUseCases: user?.preferences?.commonUseCases ?? [],
    wardrobeGoals: user?.preferences?.wardrobeGoals ?? [],
    fitPreferences: user?.bodyProfile?.fitPreferences ?? [],
    wardrobeItems,
    savedOutfits: buildSavedOutfitInputs(candidates),
  };

  const result = recommendOutfits(request);

  return {
    context: {
      occasion,
      season,
      weatherSummary: getWeatherSummary(weather, weatherResult.degraded),
      city: user?.preferences?.city ?? null,
    },
    lowData:
      wardrobeItems.filter((item) => item.status === ClothingItemStatus.AVAILABLE).length < 3,
    primaryRecommendation: buildDisplayCandidate(
      result.primaryRecommendation,
      candidates,
      itemMap,
      occasion,
    ),
    backupRecommendation: buildDisplayCandidate(
      result.backupRecommendation,
      candidates,
      itemMap,
      occasion,
    ),
  };
}

export async function getMorningQuickPickData(
  userId: string,
): Promise<MorningQuickPickData> {
  const { user, wardrobeItems, candidates, itemMap } = await loadRecommendationSourceData(userId);
  const season = inferSeasonForToday();
  const occasionOptions = deriveQuickOccasionOptions(user?.preferences?.commonUseCases ?? []);
  const { weatherResult, weather } = await resolveRecommendationWeather(user?.preferences?.city);
  const unavailableWarnings = buildUnavailableWarnings(wardrobeItems);

  const baseRequest = {
    season,
    weather,
    stylePreferences: user?.preferences?.stylePreferences ?? [],
    commonUseCases: user?.preferences?.commonUseCases ?? [],
    wardrobeGoals: user?.preferences?.wardrobeGoals ?? [],
    fitPreferences: user?.bodyProfile?.fitPreferences ?? [],
    wardrobeItems,
    savedOutfits: buildSavedOutfitInputs(candidates),
  };

  const variants = occasionOptions.map((occasion) =>
    buildQuickPickVariant(
      occasion,
      recommendOutfits({
        ...baseRequest,
        occasion,
      }),
      candidates,
      itemMap,
      unavailableWarnings,
    ),
  );

  return {
    context: {
      season,
      weatherSummary: getWeatherSummary(weather, weatherResult.degraded),
      city: user?.preferences?.city ?? null,
    },
    defaultOccasion: occasionOptions[0] ?? "Everyday",
    lowData:
      wardrobeItems.filter((item) => item.status === ClothingItemStatus.AVAILABLE).length < 3,
    variants,
  };
}
