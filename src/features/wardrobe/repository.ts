import {
  ClosetZoneType,
  ClothingImageSource,
  Prisma,
  type ClothingItem,
  type ClosetZone,
} from "@prisma/client";
import { db } from "@/lib/db";

export type WardrobeRepository = {
  upsertClosetZone: (input: {
    userId: string;
    name: string;
    type?: ClosetZoneType;
  }) => Promise<ClosetZone>;
  createClothingItem: (input: Prisma.ClothingItemCreateInput) => Promise<ClothingItem>;
  updateClothingItem: (
    itemId: string,
    input: Prisma.ClothingItemUpdateInput,
  ) => Promise<ClothingItem>;
};

export const wardrobeRepository: WardrobeRepository = {
  async upsertClosetZone({ userId, name, type = ClosetZoneType.OTHER }) {
    return db.closetZone.upsert({
      where: {
        userId_name: {
          userId,
          name,
        },
      },
      update: {
        type,
      },
      create: {
        userId,
        name,
        type,
      },
    });
  },

  async createClothingItem(input) {
    return db.clothingItem.create({
      data: input,
    });
  },

  async updateClothingItem(itemId, input) {
    return db.clothingItem.update({
      where: { id: itemId },
      data: input,
    });
  },
};

export function normalizeClothingImages(
  images: Array<{
    url: string;
    storageKey?: string;
    filename?: string;
    mimeType?: string;
    bytes?: number;
    width?: number;
    height?: number;
    source?: ClothingImageSource;
    isPrimary?: boolean;
  }>,
) {
  const hasPrimary = images.some((image) => image.isPrimary);

  return images.map((image, index) => ({
    url: image.url,
    storageKey: image.storageKey,
    filename: image.filename,
    mimeType: image.mimeType,
    bytes: image.bytes,
    width: image.width,
    height: image.height,
    source: image.source ?? ClothingImageSource.USER_UPLOAD,
    isPrimary: hasPrimary ? Boolean(image.isPrimary) : index === 0,
    sortOrder: index,
  }));
}
