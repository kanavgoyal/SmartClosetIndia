import { ClosetCategory, ClosetZoneType, ClothingItemStatus } from "@prisma/client";
import {
  clothingItemFormSchema,
  normalizeClothingItemFormValues,
} from "@/features/wardrobe/schemas";

describe("clothingItemFormSchema", () => {
  it("accepts a valid clothing item payload", () => {
    const result = clothingItemFormSchema.safeParse({
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      subcategory: "Oxford shirt",
      brand: "Uniqlo",
      color: "Stone",
      pattern: "Solid",
      fabric: "Cotton",
      size: "M",
      fit: "Regular",
      occasion: "Office",
      season: "All season",
      notes: "Reliable office staple",
      careNotes: "Cold wash",
      price: "2499",
      purchaseDate: "2026-03-01",
      status: ClothingItemStatus.AVAILABLE,
      zoneId: "",
      zoneName: "Everyday Rail",
      zoneType: ClosetZoneType.HANGING,
      images: [],
    });

    expect(result.success).toBe(true);
  });

  it("requires either an existing zone or a new zone name", () => {
    const result = clothingItemFormSchema.safeParse({
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      status: ClothingItemStatus.AVAILABLE,
      zoneId: "",
      zoneName: "",
      zoneType: ClosetZoneType.HANGING,
      images: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.zoneName?.[0]).toMatch(/existing closet zone/i);
    }
  });

  it("rejects non-positive prices and normalizes blank optionals", () => {
    const result = clothingItemFormSchema.safeParse({
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      status: ClothingItemStatus.AVAILABLE,
      price: "0",
      zoneId: "zone-1",
      zoneName: "",
      zoneType: ClosetZoneType.HANGING,
      images: [],
    });

    expect(result.success).toBe(false);

    const normalized = normalizeClothingItemFormValues({
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      subcategory: "",
      brand: "",
      color: "",
      pattern: "",
      fabric: "",
      size: "",
      fit: "",
      occasion: "",
      season: "",
      notes: "",
      careNotes: "",
      price: "",
      purchaseDate: "",
      status: ClothingItemStatus.AVAILABLE,
      zoneId: "zone-1",
      zoneName: "",
      zoneType: ClosetZoneType.HANGING,
      images: [],
    });

    expect(normalized.price).toBeUndefined();
    expect(normalized.brand).toBeUndefined();
    expect(normalized.purchaseDate).toBeUndefined();
  });

  it("rejects invalid purchase dates", () => {
    const result = clothingItemFormSchema.safeParse({
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      status: ClothingItemStatus.AVAILABLE,
      purchaseDate: "2026-99-99",
      zoneId: "zone-1",
      zoneName: "",
      zoneType: ClosetZoneType.HANGING,
      images: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.purchaseDate?.[0]).toMatch(/valid date/i);
    }
  });
});
