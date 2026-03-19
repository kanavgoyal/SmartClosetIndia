import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import {
  recommendOutfits,
  type RecommendationRequest,
  type RecommendationWardrobeItem,
} from "@/features/recommendations/engine";

function buildItem(overrides: Partial<RecommendationWardrobeItem>): RecommendationWardrobeItem {
  return {
    id: "item-1",
    name: "Item",
    category: ClosetCategory.TOP,
    status: ClothingItemStatus.AVAILABLE,
    favorite: false,
    wearCount: 3,
    occasionTags: [],
    seasonTags: [],
    ...overrides,
  };
}

function buildRequest(overrides: Partial<RecommendationRequest>): RecommendationRequest {
  return {
    occasion: "Office",
    season: "Winter",
    weather: {
      temperatureC: 16,
      precipitation: false,
      condition: "cloudy",
    },
    stylePreferences: [],
    commonUseCases: [],
    wardrobeGoals: [],
    fitPreferences: [],
    wardrobeItems: [],
    savedOutfits: [],
    ...overrides,
  };
}

describe("recommendOutfits", () => {
  it("prefers a saved outfit that matches occasion, season, and favorites", () => {
    const officeTop = buildItem({
      id: "top-1",
      name: "Oxford shirt",
      category: ClosetCategory.TOP,
      favorite: true,
      wearCount: 2,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });
    const trouser = buildItem({
      id: "bottom-1",
      name: "Tailored trouser",
      category: ClosetCategory.BOTTOM,
      wearCount: 1,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });
    const loafer = buildItem({
      id: "shoe-1",
      name: "Leather loafer",
      category: ClosetCategory.FOOTWEAR,
      wearCount: 4,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });
    const coat = buildItem({
      id: "layer-1",
      name: "Wool coat",
      category: ClosetCategory.OUTERWEAR,
      wearCount: 2,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });

    const result = recommendOutfits(
      buildRequest({
        wardrobeItems: [officeTop, trouser, loafer, coat],
        savedOutfits: [
          {
            id: "outfit-1",
            name: "Office winter uniform",
            occasion: "Office",
            isFavorite: true,
            wornAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
            items: [officeTop, trouser, loafer, coat],
          },
        ],
      }),
    );

    expect(result.primaryRecommendation?.candidateId).toBe("outfit-1");
    expect(result.primaryRecommendation?.reasons).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/matches the office occasion directly/i),
        expect.stringMatching(/saved outfit/i),
      ]),
    );
    expect(result.primaryRecommendation?.confidenceScore).toBeGreaterThanOrEqual(70);
  });

  it("generates a recommendation from wardrobe items when no saved outfits exist", () => {
    const top = buildItem({
      id: "top-1",
      name: "Relaxed tee",
      category: ClosetCategory.TOP,
      wearCount: 1,
      occasionTags: ["Everyday"],
      seasonTags: ["Summer"],
    });
    const bottom = buildItem({
      id: "bottom-1",
      name: "Linen trouser",
      category: ClosetCategory.BOTTOM,
      wearCount: 2,
      occasionTags: ["Everyday"],
      seasonTags: ["Summer"],
    });
    const shoe = buildItem({
      id: "shoe-1",
      name: "Canvas sneaker",
      category: ClosetCategory.FOOTWEAR,
      wearCount: 1,
      occasionTags: ["Everyday"],
      seasonTags: ["Summer"],
    });

    const result = recommendOutfits(
      buildRequest({
        occasion: "Everyday",
        season: "Summer",
        weather: { temperatureC: 30, precipitation: false, condition: "sunny" },
        wardrobeItems: [top, bottom, shoe],
      }),
    );

    expect(result.primaryRecommendation?.source).toBe("generated");
    expect(result.primaryRecommendation?.itemIds).toEqual(
      expect.arrayContaining(["top-1", "bottom-1", "shoe-1"]),
    );
    expect(result.primaryRecommendation?.reasons).toEqual(
      expect.arrayContaining([expect.stringMatching(/structurally complete/i)]),
    );
  });

  it("excludes saved outfits with unavailable items from final recommendations", () => {
    const unavailableTop = buildItem({
      id: "top-1",
      category: ClosetCategory.TOP,
      status: ClothingItemStatus.IN_LAUNDRY,
    });
    const bottom = buildItem({
      id: "bottom-1",
      category: ClosetCategory.BOTTOM,
    });
    const shoe = buildItem({
      id: "shoe-1",
      category: ClosetCategory.FOOTWEAR,
    });

    const result = recommendOutfits(
      buildRequest({
        wardrobeItems: [unavailableTop, bottom, shoe],
        savedOutfits: [
          {
            id: "outfit-1",
            name: "Unavailable look",
            occasion: "Office",
            isFavorite: false,
            wornAt: null,
            items: [unavailableTop, bottom, shoe],
          },
        ],
      }),
    );

    expect(result.primaryRecommendation?.candidateId).not.toBe("outfit-1");
  });

  it("penalizes incomplete outfits and prefers complete backups", () => {
    const top = buildItem({
      id: "top-1",
      category: ClosetCategory.TOP,
      occasionTags: ["Office"],
    });
    const bottom = buildItem({
      id: "bottom-1",
      category: ClosetCategory.BOTTOM,
      occasionTags: ["Office"],
    });
    const shoe = buildItem({
      id: "shoe-1",
      category: ClosetCategory.FOOTWEAR,
      occasionTags: ["Office"],
    });

    const result = recommendOutfits(
      buildRequest({
        wardrobeItems: [top, bottom, shoe],
        savedOutfits: [
          {
            id: "outfit-incomplete",
            name: "Missing footwear",
            occasion: "Office",
            isFavorite: false,
            wornAt: null,
            items: [top, bottom],
          },
        ],
      }),
    );

    expect(result.primaryRecommendation?.candidateId).not.toBe("outfit-incomplete");
    expect(result.primaryRecommendation?.source).toBe("generated");
  });

  it("reduces score for recently worn saved outfits", () => {
    const top = buildItem({
      id: "top-1",
      category: ClosetCategory.TOP,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });
    const bottom = buildItem({
      id: "bottom-1",
      category: ClosetCategory.BOTTOM,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });
    const shoe = buildItem({
      id: "shoe-1",
      category: ClosetCategory.FOOTWEAR,
      occasionTags: ["Office"],
      seasonTags: ["Winter"],
    });

    const result = recommendOutfits(
      buildRequest({
        wardrobeItems: [top, bottom, shoe],
        savedOutfits: [
          {
            id: "outfit-recent",
            name: "Worn yesterday",
            occasion: "Office",
            isFavorite: false,
            wornAt: new Date(),
            items: [top, bottom, shoe],
          },
        ],
      }),
    );

    expect(result.primaryRecommendation?.reasons).toEqual(
      expect.arrayContaining([expect.stringMatching(/worn recently/i)]),
    );
  });

  it("returns null recommendations when the wardrobe cannot form a viable outfit", () => {
    const onlyTop = buildItem({
      id: "top-1",
      category: ClosetCategory.TOP,
      status: ClothingItemStatus.AVAILABLE,
    });

    const result = recommendOutfits(
      buildRequest({
        wardrobeItems: [onlyTop],
      }),
    );

    expect(result.primaryRecommendation).toBeNull();
    expect(result.backupRecommendation).toBeNull();
  });

  it("dedupes equivalent candidates so primary and backup are not identical", () => {
    const top = buildItem({
      id: "top-1",
      category: ClosetCategory.TOP,
      occasionTags: ["Everyday"],
      seasonTags: ["Summer"],
    });
    const bottom = buildItem({
      id: "bottom-1",
      category: ClosetCategory.BOTTOM,
      occasionTags: ["Everyday"],
      seasonTags: ["Summer"],
    });
    const shoe = buildItem({
      id: "shoe-1",
      category: ClosetCategory.FOOTWEAR,
      occasionTags: ["Everyday"],
      seasonTags: ["Summer"],
    });

    const result = recommendOutfits(
      buildRequest({
        occasion: "Everyday",
        season: "Summer",
        weather: { temperatureC: 31, precipitation: false, condition: "sunny" },
        wardrobeItems: [top, bottom, shoe],
        savedOutfits: [
          {
            id: "saved-1",
            name: "Same combo",
            occasion: "Everyday",
            isFavorite: false,
            wornAt: null,
            items: [top, bottom, shoe],
          },
        ],
      }),
    );

    expect(result.primaryRecommendation).not.toBeNull();
    expect(result.backupRecommendation?.itemIds).not.toEqual(result.primaryRecommendation?.itemIds);
  });
});
