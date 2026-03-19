import { ClothingItemStatus } from "@prisma/client";
import { isClothingItemAvailableForPacking } from "@/features/wardrobe/status";

export function filterPackingEligibleItems<T extends { status: ClothingItemStatus }>(items: T[]) {
  return items.filter((item) => isClothingItemAvailableForPacking(item.status));
}
