import { ClosetCategory, ClothingItemStatus, TripType } from "@prisma/client";
import { generatePackingPlan } from "@/features/packing/engine";

describe("generatePackingPlan", () => {
  it("excludes unavailable items and produces missing-item gaps", () => {
    const result = generatePackingPlan({
      trip: {
        title: "Office trip",
        destination: "Mumbai",
        startDate: new Date("2026-04-10"),
        endDate: new Date("2026-04-12"),
        tripType: TripType.BUSINESS,
        occasionMix: ["Office"],
      },
      wardrobeItems: [
        {
          id: "top-1",
          name: "Blue shirt",
          category: ClosetCategory.TOP,
          status: ClothingItemStatus.AVAILABLE,
          brand: null,
          favorite: true,
          wearCount: 2,
          seasonTags: ["Summer"],
          occasionTags: ["Office"],
          imageUrl: null,
        },
        {
          id: "bottom-1",
          name: "Charcoal trouser",
          category: ClosetCategory.BOTTOM,
          status: ClothingItemStatus.AVAILABLE,
          brand: null,
          favorite: false,
          wearCount: 3,
          seasonTags: ["Summer"],
          occasionTags: ["Office"],
          imageUrl: null,
        },
        {
          id: "shoe-1",
          name: "Black loafer",
          category: ClosetCategory.FOOTWEAR,
          status: ClothingItemStatus.IN_LAUNDRY,
          brand: null,
          favorite: false,
          wearCount: 1,
          seasonTags: [],
          occasionTags: ["Office"],
          imageUrl: null,
        },
      ],
      outfits: [],
    });

    expect(result.excludedItems).toHaveLength(1);
    expect(result.excludedItems[0]?.id).toBe("shoe-1");
    expect(result.missingItems.some((gap) => gap.category === ClosetCategory.FOOTWEAR)).toBe(true);
  });

  it("uses outfit patterns and produces recommended wardrobe items", () => {
    const result = generatePackingPlan({
      trip: {
        title: "Weekend break",
        destination: "Goa",
        startDate: new Date("2026-05-01"),
        endDate: new Date("2026-05-03"),
        tripType: TripType.LEISURE,
        occasionMix: ["Everyday", "Vacation"],
      },
      wardrobeItems: [
        {
          id: "top-1",
          name: "White tee",
          category: ClosetCategory.TOP,
          status: ClothingItemStatus.AVAILABLE,
          brand: null,
          favorite: true,
          wearCount: 1,
          seasonTags: ["Summer"],
          occasionTags: ["Everyday", "Vacation"],
          imageUrl: null,
        },
        {
          id: "bottom-1",
          name: "Khaki shorts",
          category: ClosetCategory.BOTTOM,
          status: ClothingItemStatus.AVAILABLE,
          brand: null,
          favorite: false,
          wearCount: 2,
          seasonTags: ["Summer"],
          occasionTags: ["Vacation"],
          imageUrl: null,
        },
        {
          id: "shoe-1",
          name: "Canvas sneaker",
          category: ClosetCategory.FOOTWEAR,
          status: ClothingItemStatus.AVAILABLE,
          brand: null,
          favorite: false,
          wearCount: 2,
          seasonTags: ["Summer"],
          occasionTags: ["Everyday"],
          imageUrl: null,
        },
      ],
      outfits: [
        {
          id: "outfit-1",
          occasion: "Vacation",
          items: [
            { clothingItemId: "top-1", category: ClosetCategory.TOP },
            { clothingItemId: "bottom-1", category: ClosetCategory.BOTTOM },
            { clothingItemId: "shoe-1", category: ClosetCategory.FOOTWEAR },
          ],
        },
      ],
    });

    expect(result.items.length).toBeGreaterThan(0);
    expect(result.reasons.some((reason) => reason.includes("saved outfit pattern"))).toBe(true);
  });
});
