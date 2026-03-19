import { Prisma } from "@prisma/client";
import {
  normalizeClothingImages,
  wardrobeRepository,
  type WardrobeRepository,
} from "@/features/wardrobe/repository";
import type { ClothingFormInput } from "@/features/wardrobe/types";

function buildAttributesPayload(input: ClothingFormInput) {
  if (
    !input.fabric &&
    !input.pattern &&
    !input.primaryColor &&
    !input.fitLabel &&
    !input.careNotes
  ) {
    return undefined;
  }

  return {
    material: input.fabric,
    pattern: input.pattern,
    colorFamily: input.primaryColor,
    fitTags: input.fitLabel ? [input.fitLabel] : [],
    careTags: input.careNotes ? [input.careNotes] : [],
    careNotes: input.careNotes,
  };
}

function buildBaseItemFields(input: ClothingFormInput, zoneId?: string) {
  const images = normalizeClothingImages(input.imageUrls ?? []);

  return {
    name: input.name,
    category: input.category,
    subcategory: input.subcategory,
    status: input.status,
    primaryColor: input.primaryColor,
    brand: input.brand,
    sizeLabel: input.sizeLabel,
    fitLabel: input.fitLabel,
    notes: input.notes,
    tags: [],
    seasonTags: input.season ? [input.season] : [],
    occasionTags: input.occasion ? [input.occasion] : [],
    purchaseDate: input.purchaseDate,
    statusUpdatedAt: input.statusUpdatedAt,
    purchasePrice:
      typeof input.purchasePrice === "number"
        ? new Prisma.Decimal(input.purchasePrice)
        : undefined,
    zone: zoneId
      ? {
          connect: { id: zoneId },
        }
      : undefined,
    images: images.length
      ? {
          create: images,
        }
      : undefined,
  };
}

function buildItemCreateInput(
  input: ClothingFormInput,
  zoneId?: string,
): Omit<Prisma.ClothingItemCreateInput, "user"> {
  const attributes = buildAttributesPayload(input);

  return {
    ...buildBaseItemFields(input, zoneId),
    attributes: attributes
      ? {
          create: attributes,
        }
      : undefined,
  };
}

function buildItemUpdateInput(
  input: ClothingFormInput,
  zoneId?: string,
): Prisma.ClothingItemUpdateInput {
  const attributes = buildAttributesPayload(input);
  const images = normalizeClothingImages(input.imageUrls ?? []);

  return {
    name: input.name,
    category: input.category,
    subcategory: input.subcategory,
    status: input.status,
    primaryColor: input.primaryColor,
    brand: input.brand,
    sizeLabel: input.sizeLabel,
    fitLabel: input.fitLabel,
    notes: input.notes,
    tags: [],
    seasonTags: input.season ? [input.season] : [],
    occasionTags: input.occasion ? [input.occasion] : [],
    purchaseDate: input.purchaseDate,
    statusUpdatedAt: input.statusUpdatedAt,
    purchasePrice:
      typeof input.purchasePrice === "number"
        ? new Prisma.Decimal(input.purchasePrice)
        : null,
    zone: zoneId
      ? {
          connect: { id: zoneId },
        }
      : {
          disconnect: true,
        },
    images: {
      deleteMany: {},
      ...(images.length
        ? {
            create: images,
          }
        : {}),
    },
    attributes: attributes
      ? {
          upsert: {
            create: attributes,
            update: attributes,
          },
        }
      : undefined,
  };
}

async function resolveZone(
  input: ClothingFormInput,
  repository: WardrobeRepository,
) {
  if (input.zoneId) {
    return input.zoneId;
  }

  if (!input.zoneName) {
    return undefined;
  }

  const zone = await repository.upsertClosetZone({
    userId: input.userId,
    name: input.zoneName,
    type: input.zoneType,
  });

  return zone.id;
}

export async function createClothingItemAggregate(
  input: ClothingFormInput,
  repository: WardrobeRepository = wardrobeRepository,
) {
  const zoneId = await resolveZone(input, repository);

  const createInput: Prisma.ClothingItemCreateInput = {
    user: {
      connect: { id: input.userId },
    },
    ...buildItemCreateInput(input, zoneId),
  };

  return repository.createClothingItem(createInput);
}

export async function updateClothingItemAggregate(
  itemId: string,
  input: ClothingFormInput,
  repository: WardrobeRepository = wardrobeRepository,
) {
  const zoneId = await resolveZone(input, repository);
  const updateInput = buildItemUpdateInput(input, zoneId);

  return repository.updateClothingItem(itemId, updateInput);
}
