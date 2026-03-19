import { ClosetCategory, OutfitItemRole } from "@prisma/client";

export function getOutfitItemRole(category: ClosetCategory): OutfitItemRole {
  switch (category) {
    case ClosetCategory.FOOTWEAR:
      return OutfitItemRole.FOOTWEAR;
    case ClosetCategory.ACCESSORY:
      return OutfitItemRole.ACCESSORY;
    case ClosetCategory.OUTERWEAR:
      return OutfitItemRole.LAYER;
    default:
      return OutfitItemRole.CORE;
  }
}
