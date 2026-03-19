import { ClosetCategory, ClothingImageSource, ClothingItemStatus } from "@prisma/client";
import {
  createWardrobeQueryString,
  filterAndSortWardrobeItems,
  parseWardrobeQueryState,
} from "@/features/wardrobe/list-state";
import type { EditableClothingItem } from "@/features/wardrobe/types";

const items: EditableClothingItem[] = [
  {
    id: "1",
    name: "Navy Office Shirt",
    category: ClosetCategory.TOP,
    subcategory: "Oxford shirt",
    brand: "Uniqlo",
    primaryColor: "Blue",
    sizeLabel: "M",
    fitLabel: "Regular",
    status: ClothingItemStatus.AVAILABLE,
    notes: null,
    purchaseDate: null,
    purchasePrice: null,
    wearCount: 5,
    favorite: false,
    statusUpdatedAt: new Date("2026-03-15T00:00:00Z"),
    seasonTags: ["All season"],
    occasionTags: ["Office"],
    zoneId: "zone-1",
    zone: { id: "zone-1", name: "Work Rail", type: "HANGING" },
    images: [
      {
        url: "https://example.com/1.jpg",
        storageKey: "uploads/1.jpg",
        filename: "1.jpg",
        mimeType: "image/jpeg",
        bytes: 1000,
        source: ClothingImageSource.USER_UPLOAD,
        isPrimary: true,
      },
    ],
    attributes: { pattern: "Solid", material: "Cotton", careNotes: null },
    createdAt: new Date("2026-03-10T00:00:00Z"),
    updatedAt: new Date("2026-03-15T00:00:00Z"),
  },
  {
    id: "2",
    name: "Travel Chino",
    category: ClosetCategory.BOTTOM,
    subcategory: "Chinos",
    brand: "Zara",
    primaryColor: "Brown",
    sizeLabel: "32",
    fitLabel: "Slim",
    status: ClothingItemStatus.AVAILABLE,
    notes: null,
    purchaseDate: null,
    purchasePrice: null,
    wearCount: 8,
    favorite: true,
    statusUpdatedAt: new Date("2026-03-18T00:00:00Z"),
    seasonTags: ["Summer"],
    occasionTags: ["Travel"],
    zoneId: "zone-2",
    zone: { id: "zone-2", name: "Travel Shelf", type: "SHELF" },
    images: [],
    attributes: { pattern: "Solid", material: "Twill", careNotes: null },
    createdAt: new Date("2026-03-18T00:00:00Z"),
    updatedAt: new Date("2026-03-18T00:00:00Z"),
  },
  {
    id: "3",
    name: "Evening Blazer",
    category: ClosetCategory.OUTERWEAR,
    subcategory: "Blazer",
    brand: "Mango",
    primaryColor: "Black",
    sizeLabel: "L",
    fitLabel: "Tailored",
    status: ClothingItemStatus.IN_LAUNDRY,
    notes: null,
    purchaseDate: null,
    purchasePrice: null,
    wearCount: 2,
    favorite: false,
    statusUpdatedAt: new Date("2026-03-19T00:00:00Z"),
    seasonTags: ["Winter"],
    occasionTags: ["Evening"],
    zoneId: "zone-1",
    zone: { id: "zone-1", name: "Work Rail", type: "HANGING" },
    images: [],
    attributes: { pattern: "Solid", material: "Wool", careNotes: null },
    createdAt: new Date("2026-03-01T00:00:00Z"),
    updatedAt: new Date("2026-03-19T00:00:00Z"),
  },
];

describe("wardrobe list state", () => {
  it("parses and serializes query state", () => {
    const state = parseWardrobeQueryState({
      q: "shirt",
      view: "grid",
      sort: "alphabetical",
      category: "TOP",
    });

    expect(state).toEqual({
      q: "shirt",
      view: "grid",
      sort: "alphabetical",
      category: "TOP",
      occasion: "",
      season: "",
      brand: "",
      zone: "",
      status: "",
    });
    expect(createWardrobeQueryString(state)).toContain("view=grid");
  });

  it("filters wardrobe items by search and multiple facets", () => {
    const result = filterAndSortWardrobeItems(items, {
      q: "travel",
      view: "list",
      sort: "recent",
      category: ClosetCategory.BOTTOM,
      occasion: "Travel",
      season: "Summer",
      brand: "Zara",
      zone: "Travel Shelf",
      status: ClothingItemStatus.AVAILABLE,
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("2");
  });

  it("sorts wardrobe items by most used and alphabetical", () => {
    const mostUsed = filterAndSortWardrobeItems(items, {
      q: "",
      view: "list",
      sort: "most-used",
      category: "",
      occasion: "",
      season: "",
      brand: "",
      zone: "",
      status: "",
    });
    const alphabetical = filterAndSortWardrobeItems(items, {
      q: "",
      view: "grid",
      sort: "alphabetical",
      category: "",
      occasion: "",
      season: "",
      brand: "",
      zone: "",
      status: "",
    });

    expect(mostUsed.map((item) => item.id)).toEqual(["2", "1", "3"]);
    expect(alphabetical.map((item) => item.name)).toEqual([
      "Evening Blazer",
      "Navy Office Shirt",
      "Travel Chino",
    ]);
  });
});
