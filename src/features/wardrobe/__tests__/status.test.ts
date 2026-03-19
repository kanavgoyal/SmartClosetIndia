import { ClothingItemStatus } from "@prisma/client";
import {
  canTransitionClothingItemStatus,
  getClothingItemStatusLabel,
  isClothingItemAvailableForPacking,
  isClothingItemAvailableForRecommendation,
} from "@/features/wardrobe/status";
import { filterPackingEligibleItems } from "@/features/wardrobe/packing";
import { filterRecommendationEligibleItems } from "@/features/recommendations/service";

describe("clothing item status engine", () => {
  it("labels statuses for UI consistently", () => {
    expect(getClothingItemStatusLabel(ClothingItemStatus.IN_DRY_CLEAN)).toBe("In dry clean");
    expect(getClothingItemStatusLabel(ClothingItemStatus.LENT_OUT)).toBe("Lent out");
  });

  it("allows sensible transitions and blocks retired restoration", () => {
    expect(
      canTransitionClothingItemStatus(ClothingItemStatus.AVAILABLE, ClothingItemStatus.PACKED),
    ).toBe(true);
    expect(
      canTransitionClothingItemStatus(ClothingItemStatus.DAMAGED, ClothingItemStatus.IN_ALTERATION),
    ).toBe(true);
    expect(
      canTransitionClothingItemStatus(ClothingItemStatus.RETIRED, ClothingItemStatus.AVAILABLE),
    ).toBe(false);
  });

  it("filters downstream recommendation and packing candidates to available items only", () => {
    const items = [
      { id: "1", status: ClothingItemStatus.AVAILABLE },
      { id: "2", status: ClothingItemStatus.IN_LAUNDRY },
      { id: "3", status: ClothingItemStatus.PACKED },
      { id: "4", status: ClothingItemStatus.IN_STORAGE },
    ];

    expect(isClothingItemAvailableForRecommendation(ClothingItemStatus.AVAILABLE)).toBe(true);
    expect(isClothingItemAvailableForRecommendation(ClothingItemStatus.PACKED)).toBe(false);
    expect(isClothingItemAvailableForPacking(ClothingItemStatus.AVAILABLE)).toBe(true);
    expect(isClothingItemAvailableForPacking(ClothingItemStatus.IN_STORAGE)).toBe(false);
    expect(filterRecommendationEligibleItems(items).map((item) => item.id)).toEqual(["1"]);
    expect(filterPackingEligibleItems(items).map((item) => item.id)).toEqual(["1"]);
  });
});
