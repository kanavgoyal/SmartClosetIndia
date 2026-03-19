import { ClosetCategory, ClosetZoneType, ClothingImageSource } from "@prisma/client";
import { createClothingItemAggregate } from "@/features/wardrobe/service";

describe("createClothingItemAggregate", () => {
  it("creates a closet zone when only zoneName is provided", async () => {
    const repository = {
      upsertClosetZone: vi.fn().mockResolvedValue({ id: "zone-1" }),
      createClothingItem: vi.fn().mockResolvedValue({ id: "item-1" }),
      updateClothingItem: vi.fn(),
    };

    await createClothingItemAggregate(
      {
        userId: "user-1",
        zoneName: "Travel Shelf",
        zoneType: ClosetZoneType.SHELF,
        name: "Travel Blazer",
        category: ClosetCategory.OUTERWEAR,
        status: "AVAILABLE",
        imageUrls: [
          {
            url: "https://example.com/blazer.jpg",
            filename: "blazer.jpg",
            mimeType: "image/jpeg",
            bytes: 1024,
            source: ClothingImageSource.USER_UPLOAD,
          },
        ],
      },
      repository,
    );

    expect(repository.upsertClosetZone).toHaveBeenCalledWith({
      userId: "user-1",
      name: "Travel Shelf",
      type: ClosetZoneType.SHELF,
    });
    expect(repository.createClothingItem).toHaveBeenCalledTimes(1);
  });

  it("normalizes images so the first image becomes primary when none is marked", async () => {
    const repository = {
      upsertClosetZone: vi.fn(),
      createClothingItem: vi.fn().mockResolvedValue({ id: "item-1" }),
      updateClothingItem: vi.fn(),
    };

    await createClothingItemAggregate(
      {
        userId: "user-1",
        name: "Oxford Shirt",
        category: ClosetCategory.TOP,
        status: "AVAILABLE",
        imageUrls: [
          {
            url: "https://example.com/1.jpg",
            filename: "1.jpg",
            mimeType: "image/jpeg",
            bytes: 1024,
            source: ClothingImageSource.IMPORTED,
          },
          {
            url: "https://example.com/2.jpg",
            filename: "2.jpg",
            mimeType: "image/jpeg",
            bytes: 2048,
            source: ClothingImageSource.USER_UPLOAD,
          },
        ],
      },
      repository,
    );

    const createCall = repository.createClothingItem.mock.calls[0][0];
    expect(createCall.images.create[0].isPrimary).toBe(true);
    expect(createCall.images.create[1].isPrimary).toBe(false);
  });
});
