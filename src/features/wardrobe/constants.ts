import { ClosetCategory, ClothingItemStatus, ClosetZoneType } from "@prisma/client";

export const clothingCategoryOptions = [
  ClosetCategory.TOP,
  ClosetCategory.BOTTOM,
  ClosetCategory.OUTERWEAR,
  ClosetCategory.FOOTWEAR,
  ClosetCategory.ACCESSORY,
  ClosetCategory.FORMAL,
  ClosetCategory.ACTIVEWEAR,
  ClosetCategory.LOUNGEWEAR,
  ClosetCategory.OTHER,
] as const;

export const clothingStatusOptions = [
  ClothingItemStatus.AVAILABLE,
  ClothingItemStatus.IN_LAUNDRY,
  ClothingItemStatus.IN_DRY_CLEAN,
  ClothingItemStatus.IN_IRONING,
  ClothingItemStatus.IN_ALTERATION,
  ClothingItemStatus.IN_STORAGE,
  ClothingItemStatus.PACKED,
  ClothingItemStatus.DAMAGED,
  ClothingItemStatus.LENT_OUT,
  ClothingItemStatus.RETIRED,
] as const;

export const closetZoneTypeOptions = [
  ClosetZoneType.HANGING,
  ClosetZoneType.DRAWER,
  ClosetZoneType.SHELF,
  ClosetZoneType.STORAGE,
  ClosetZoneType.ENTRYWAY,
  ClosetZoneType.LAUNDRY,
  ClosetZoneType.OTHER,
] as const;

export const seasonOptions = ["All season", "Spring", "Summer", "Monsoon", "Autumn", "Winter"] as const;
export const occasionOptions = [
  "Everyday",
  "Office",
  "Travel",
  "Evening",
  "Workout",
  "Event",
  "Vacation",
] as const;

export const fitOptions = ["Slim", "Regular", "Relaxed", "Oversized", "Tailored"] as const;
