import { ClothingItemStatus } from "@prisma/client";

export const clothingItemStatusLabels: Record<ClothingItemStatus, string> = {
  [ClothingItemStatus.AVAILABLE]: "Available",
  [ClothingItemStatus.IN_LAUNDRY]: "In laundry",
  [ClothingItemStatus.IN_DRY_CLEAN]: "In dry clean",
  [ClothingItemStatus.IN_IRONING]: "In ironing",
  [ClothingItemStatus.IN_ALTERATION]: "In alteration",
  [ClothingItemStatus.IN_STORAGE]: "In storage",
  [ClothingItemStatus.PACKED]: "Packed",
  [ClothingItemStatus.DAMAGED]: "Damaged",
  [ClothingItemStatus.LENT_OUT]: "Lent out",
  [ClothingItemStatus.RETIRED]: "Retired",
};

const allowedTransitions: Record<ClothingItemStatus, ClothingItemStatus[]> = {
  [ClothingItemStatus.AVAILABLE]: [
    ClothingItemStatus.IN_LAUNDRY,
    ClothingItemStatus.IN_DRY_CLEAN,
    ClothingItemStatus.IN_IRONING,
    ClothingItemStatus.IN_ALTERATION,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.PACKED,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.LENT_OUT,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.AVAILABLE,
  ],
  [ClothingItemStatus.IN_LAUNDRY]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.IN_DRY_CLEAN,
    ClothingItemStatus.IN_IRONING,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.IN_LAUNDRY,
  ],
  [ClothingItemStatus.IN_DRY_CLEAN]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.IN_IRONING,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.IN_DRY_CLEAN,
  ],
  [ClothingItemStatus.IN_IRONING]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.PACKED,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.IN_IRONING,
  ],
  [ClothingItemStatus.IN_ALTERATION]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.IN_ALTERATION,
  ],
  [ClothingItemStatus.IN_STORAGE]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.PACKED,
    ClothingItemStatus.LENT_OUT,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.IN_STORAGE,
  ],
  [ClothingItemStatus.PACKED]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.IN_LAUNDRY,
    ClothingItemStatus.IN_DRY_CLEAN,
    ClothingItemStatus.IN_IRONING,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.PACKED,
  ],
  [ClothingItemStatus.DAMAGED]: [
    ClothingItemStatus.IN_ALTERATION,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.DAMAGED,
  ],
  [ClothingItemStatus.LENT_OUT]: [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.DAMAGED,
    ClothingItemStatus.RETIRED,
    ClothingItemStatus.LENT_OUT,
  ],
  [ClothingItemStatus.RETIRED]: [ClothingItemStatus.RETIRED],
};

export function getClothingItemStatusLabel(status: ClothingItemStatus | string) {
  if (status in clothingItemStatusLabels) {
    return clothingItemStatusLabels[status as ClothingItemStatus];
  }

  return String(status).replaceAll("_", " ");
}

export function canTransitionClothingItemStatus(
  currentStatus: ClothingItemStatus,
  nextStatus: ClothingItemStatus,
) {
  return allowedTransitions[currentStatus].includes(nextStatus);
}

export function isClothingItemAvailableForRecommendation(status: ClothingItemStatus) {
  return status === ClothingItemStatus.AVAILABLE;
}

export function isClothingItemAvailableForPacking(status: ClothingItemStatus) {
  return status === ClothingItemStatus.AVAILABLE;
}
