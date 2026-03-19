import { ClosetZoneType, ClothingItemStatus } from "@prisma/client";
import {
  buildClosetZoneSummaries,
  buildOrganizationSuggestions,
  buildZoneDetailSuggestions,
} from "@/features/closet-zones/suggestions";
import type { EditableClothingItem } from "@/features/wardrobe/types";

function createItem(overrides: Partial<EditableClothingItem>): EditableClothingItem {
  return {
    id: "item-1",
    name: "Oxford Shirt",
    category: "TOP",
    subcategory: null,
    brand: null,
    primaryColor: null,
    sizeLabel: null,
    fitLabel: null,
    status: ClothingItemStatus.AVAILABLE,
    notes: null,
    purchaseDate: null,
    purchasePrice: null,
    wearCount: 0,
    favorite: false,
    statusUpdatedAt: new Date("2026-03-19T00:00:00.000Z"),
    seasonTags: [],
    occasionTags: [],
    zoneId: "zone-1",
    zone: {
      id: "zone-1",
      name: "Daily Rail",
      type: ClosetZoneType.HANGING,
    },
    images: [],
    attributes: null,
    createdAt: new Date("2026-03-19T00:00:00.000Z"),
    updatedAt: new Date("2026-03-19T00:00:00.000Z"),
    ...overrides,
  };
}

describe("closet zone suggestions", () => {
  it("builds summaries with item counts and dominant category", () => {
    const summaries = buildClosetZoneSummaries(
      [
        { id: "zone-1", name: "Daily Rail", type: ClosetZoneType.HANGING, description: null },
      ],
      [
        createItem({ id: "item-1", category: "TOP" }),
        createItem({ id: "item-2", category: "TOP" }),
        createItem({ id: "item-3", category: "BOTTOM" }),
      ],
    );

    expect(summaries[0]).toMatchObject({
      itemCount: 3,
      dominantCategory: "TOP",
    });
  });

  it("flags unassigned and overloaded situations", () => {
    const items = [
      createItem({ id: "item-0", zoneId: null, zone: null }),
      ...Array.from({ length: 8 }, (_, index) =>
        createItem({
          id: `item-${index + 1}`,
          favorite: index < 3,
        }),
      ),
    ];

    const suggestions = buildOrganizationSuggestions(
      [
        { id: "zone-1", name: "Daily Rail", type: ClosetZoneType.HANGING, description: null },
        { id: "zone-2", name: "Storage Shelf", type: ClosetZoneType.SHELF, description: null },
      ],
      items,
    );

    expect(suggestions.some((suggestion) => suggestion.title === "Assign loose items")).toBe(true);
    expect(suggestions.some((suggestion) => suggestion.title === "Split Daily Rail")).toBe(true);
  });

  it("builds zone detail suggestions for unavailable items", () => {
    const summary = {
      id: "zone-1",
      name: "Daily Rail",
      type: ClosetZoneType.HANGING,
      description: null,
      itemCount: 2,
      favoriteItemCount: 0,
      dominantCategory: "TOP",
    };

    const suggestions = buildZoneDetailSuggestions(summary, [
      createItem({ id: "item-1", status: ClothingItemStatus.AVAILABLE }),
      createItem({ id: "item-2", status: ClothingItemStatus.IN_LAUNDRY }),
    ]);

    expect(suggestions.some((suggestion) => suggestion.title === "Review unavailable pieces")).toBe(true);
  });
});
