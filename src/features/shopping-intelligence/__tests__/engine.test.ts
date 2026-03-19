import { ClosetCategory } from "@prisma/client";
import {
  analyzeWishlistCandidate,
  generateShoppingIntelligence,
} from "@/features/shopping-intelligence/engine";
import type { ShoppingIntelligenceRequest, ShoppingWardrobeItem } from "@/features/shopping-intelligence/types";

function createItem(overrides: Partial<ShoppingWardrobeItem>): ShoppingWardrobeItem {
  return {
    id: "item-1",
    name: "Oxford Shirt",
    category: ClosetCategory.TOP,
    subcategory: null,
    brand: null,
    primaryColor: null,
    favorite: false,
    wearCount: 0,
    status: "AVAILABLE",
    seasonTags: [],
    occasionTags: [],
    ...overrides,
  };
}

function createRequest(overrides?: Partial<ShoppingIntelligenceRequest>): ShoppingIntelligenceRequest {
  return {
    wardrobeItems: [
      createItem({ id: "top-1", category: ClosetCategory.TOP, occasionTags: ["Office"], seasonTags: ["Summer"] }),
      createItem({ id: "bottom-1", category: ClosetCategory.BOTTOM, occasionTags: ["Office"] }),
      createItem({ id: "shoe-1", category: ClosetCategory.FOOTWEAR }),
    ],
    outfits: [
      {
        id: "outfit-1",
        occasion: "Office",
        items: [
          { clothingItemId: "top-1", category: ClosetCategory.TOP },
          { clothingItemId: "bottom-1", category: ClosetCategory.BOTTOM },
          { clothingItemId: "shoe-1", category: ClosetCategory.FOOTWEAR },
        ],
      },
    ],
    profile: {
      stylePreferences: [],
      commonUseCases: ["Office days"],
      wardrobeGoals: ["Versatility"],
      fitPreferences: [],
      city: "Bengaluru",
    },
    wishlistCandidates: [],
    ...overrides,
  };
}

describe("shopping intelligence engine", () => {
  it("detects core wardrobe gaps", () => {
    const result = generateShoppingIntelligence(
      createRequest({
        wardrobeItems: [createItem({ id: "top-1", category: ClosetCategory.TOP })],
      }),
    );

    expect(result.gaps.some((gap) => gap.category === ClosetCategory.BOTTOM)).toBe(true);
    expect(result.gaps.some((gap) => gap.category === ClosetCategory.FOOTWEAR)).toBe(true);
  });

  it("flags strong duplicate purchases", () => {
    const insight = analyzeWishlistCandidate(
      {
        name: "Oxford Shirt",
        category: ClosetCategory.TOP,
        brand: "Uniqlo",
        primaryColor: "Blue",
      },
      createRequest({
        wardrobeItems: [
          createItem({
            id: "top-1",
            name: "Oxford Shirt",
            category: ClosetCategory.TOP,
            brand: "Uniqlo",
            primaryColor: "Blue",
          }),
          createItem({ id: "bottom-1", category: ClosetCategory.BOTTOM }),
          createItem({ id: "shoe-1", category: ClosetCategory.FOOTWEAR }),
        ],
      }),
    );

    expect(insight.duplicateWarning).toMatchObject({
      level: "high",
    });
    expect(insight.duplicateWarning?.conflictingItemIds).toContain("top-1");
  });

  it("computes compatibility and combinations for a purposeful purchase", () => {
    const insight = analyzeWishlistCandidate(
      {
        name: "Lightweight Blazer",
        category: ClosetCategory.OUTERWEAR,
        occasionTags: ["Office"],
        seasonTags: ["Summer"],
      },
      createRequest(),
    );

    expect(insight.compatibility.createsCombinations).toBeGreaterThan(0);
    expect(insight.compatibility.score).toBeGreaterThan(50);
  });

  it("produces buy-with-purpose recommendations from gaps", () => {
    const result = generateShoppingIntelligence(
      createRequest({
        wardrobeItems: [
          createItem({ id: "top-1", category: ClosetCategory.TOP }),
          createItem({ id: "bottom-1", category: ClosetCategory.BOTTOM }),
        ],
      }),
    );

    expect(result.buyWithPurposeRecommendations.some((recommendation) => recommendation.category === ClosetCategory.FOOTWEAR)).toBe(true);
  });

  it("evaluates wishlist candidates alongside the wardrobe snapshot", () => {
    const result = generateShoppingIntelligence(
      createRequest({
        wishlistCandidates: [
          {
            id: "wish-1",
            name: "Everyday sneakers",
            category: ClosetCategory.FOOTWEAR,
          },
        ],
      }),
    );

    expect(result.duplicateWarnings).toHaveLength(1);
    expect(result.duplicateWarnings[0]?.candidateName).toBe("Everyday sneakers");
  });
});
