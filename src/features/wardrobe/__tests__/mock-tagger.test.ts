import { ClosetCategory } from "@prisma/client";
import { DeterministicMockClothingTagger } from "@/features/wardrobe/mock-tagger";

describe("DeterministicMockClothingTagger", () => {
  it("infers likely attributes from image metadata keywords", async () => {
    const service = new DeterministicMockClothingTagger();

    const result = await service.suggestTags({
      image: {
        url: "https://cdn.smartcloset.ai/uploads/navy-striped-office-shirt.jpg",
        storageKey: "uploads/wardrobe/user-1/navy-striped-office-shirt.jpg",
        filename: "navy-striped-office-shirt.jpg",
        mimeType: "image/jpeg",
        bytes: 1200,
        width: 1200,
        height: 1600,
        source: "USER_UPLOAD",
      },
    });

    expect(result.category).toBe(ClosetCategory.TOP);
    expect(result.color).toBe("Blue");
    expect(result.pattern).toBe("Striped");
    expect(result.occasion).toBe("Office");
    expect(result.confidence).toBe("medium");
  });

  it("falls back to low-confidence generic suggestions when keywords are weak", async () => {
    const service = new DeterministicMockClothingTagger();

    const result = await service.suggestTags({
      image: {
        url: "https://cdn.smartcloset.ai/uploads/item-1.jpg",
        storageKey: "uploads/wardrobe/user-1/item-1.jpg",
        filename: "item-1.jpg",
        mimeType: "image/jpeg",
        bytes: 1200,
        source: "USER_UPLOAD",
      },
    });

    expect(result.season).toBe("All season");
    expect(result.occasion).toBe("Everyday");
    expect(result.confidence).toBe("low");
  });
});
