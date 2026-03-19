import { randomUUID } from "node:crypto";
import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { evaluateLook } from "@/features/outfit-review/engine";
import type { LookReviewWardrobeItem } from "@/features/outfit-review/types";

function createItem(overrides: Partial<LookReviewWardrobeItem>): LookReviewWardrobeItem {
  return {
    id: randomUUID(),
    name: "Item",
    category: ClosetCategory.TOP,
    status: ClothingItemStatus.AVAILABLE,
    brand: null,
    primaryColor: "Navy",
    pattern: "Solid",
    favorite: false,
    occasionTags: ["Office"],
    imageUrl: null,
    ...overrides,
  };
}

describe("evaluateLook", () => {
  it("scores a complete office look strongly", () => {
    const result = evaluateLook({
      occasion: "Office",
      items: [
        createItem({ name: "Oxford shirt", category: ClosetCategory.TOP, primaryColor: "Blue" }),
        createItem({ name: "Trousers", category: ClosetCategory.BOTTOM, primaryColor: "Navy" }),
        createItem({ name: "Loafers", category: ClosetCategory.FOOTWEAR, primaryColor: "Brown" }),
      ],
    });

    expect(result.styleCoherenceScore).toBeGreaterThanOrEqual(75);
    expect(result.colorHarmonyScore).toBeGreaterThanOrEqual(65);
    expect(result.occasionSuitabilityLabel).toMatch(/office/i);
  });

  it("recommends a practical fix when core outfit structure is missing", () => {
    const result = evaluateLook({
      occasion: "Office",
      items: [
        createItem({ name: "Oxford shirt", category: ClosetCategory.TOP }),
        createItem({ name: "Watch", category: ClosetCategory.ACCESSORY }),
      ],
    });

    expect(result.styleCoherenceScore).toBeLessThan(65);
    expect(result.improvementSuggestions.join(" ")).toMatch(/footwear|bottom/i);
  });

  it("flags overly busy color and pattern combinations constructively", () => {
    const result = evaluateLook({
      occasion: "Event",
      items: [
        createItem({ category: ClosetCategory.TOP, primaryColor: "Red", pattern: "Striped", occasionTags: ["Event"] }),
        createItem({ category: ClosetCategory.BOTTOM, primaryColor: "Green", pattern: "Checked", occasionTags: ["Event"] }),
        createItem({ category: ClosetCategory.FOOTWEAR, primaryColor: "Yellow", occasionTags: ["Event"] }),
      ],
    });

    expect(result.colorHarmonyScore).toBeLessThan(65);
    expect(result.improvementSuggestions.join(" ")).toMatch(/palette|patterned/i);
  });

  it("keeps response language constructive even when photo/provider notes are harsh", () => {
    const result = evaluateLook({
      occasion: "Everyday",
      items: [
        createItem({ category: ClosetCategory.TOP }),
        createItem({ category: ClosetCategory.BOTTOM }),
        createItem({ category: ClosetCategory.FOOTWEAR }),
      ],
      photoAnalysis: {
        status: "analyzed",
        provider: "test",
        notes: ["This looks bad and ugly for the occasion."],
      },
    });

    expect(result.photoNote).not.toMatch(/bad|ugly/i);
    expect(result.summary).not.toMatch(/bad|ugly|wrong/i);
    expect(result.improvementSuggestions.join(" ")).not.toMatch(/bad|ugly|wrong/i);
  });
});
