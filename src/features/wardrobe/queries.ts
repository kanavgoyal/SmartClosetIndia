import { db } from "@/lib/db";
import type {
  ClothingImageSource,
  ClothingItemStatus,
  LaundryBatchStatus,
  LaundryServiceType,
} from "@prisma/client";
import { isLaundryBatchOpen } from "@/features/laundry/service";
import type {
  ClosetZoneOption,
  EditableClothingItem,
  LaundryLinkageSummary,
} from "@/features/wardrobe/types";

const clothingItemSelect = {
  id: true,
  name: true,
  category: true,
  subcategory: true,
  brand: true,
  primaryColor: true,
  sizeLabel: true,
  fitLabel: true,
  status: true,
  notes: true,
  purchaseDate: true,
  purchasePrice: true,
  wearCount: true,
  favorite: true,
  statusUpdatedAt: true,
  seasonTags: true,
  occasionTags: true,
  zoneId: true,
  zone: {
    select: {
      id: true,
      name: true,
      type: true,
    },
  },
  images: {
    orderBy: {
      sortOrder: "asc",
    },
    select: {
      url: true,
      storageKey: true,
      filename: true,
      mimeType: true,
      bytes: true,
      width: true,
      height: true,
      source: true,
      isPrimary: true,
    },
  },
  attributes: {
    select: {
      pattern: true,
      material: true,
      careNotes: true,
    },
  },
  createdAt: true,
  updatedAt: true,
} as const;

function mapEditableClothingItem(item: {
  id: string;
  name: string;
  category: string;
  subcategory: string | null;
  brand: string | null;
  primaryColor: string | null;
  sizeLabel: string | null;
  fitLabel: string | null;
  status: ClothingItemStatus;
  notes: string | null;
  purchaseDate: Date | null;
  purchasePrice: unknown;
  wearCount: number;
  favorite: boolean;
  statusUpdatedAt: Date;
  seasonTags: string[];
  occasionTags: string[];
  zoneId: string | null;
  zone: ClosetZoneOption | null;
  images: Array<{
    url: string;
    storageKey: string | null;
    filename: string | null;
    mimeType: string | null;
    bytes: number | null;
    width: number | null;
    height: number | null;
    source: ClothingImageSource;
    isPrimary: boolean;
  }>;
  attributes: {
    pattern: string | null;
    material: string | null;
    careNotes: string | null;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}): EditableClothingItem {
  const normalizedPurchasePrice =
    item.purchasePrice == null ? null : Number(item.purchasePrice);

  return {
    id: item.id,
    name: item.name,
    category: item.category,
    subcategory: item.subcategory,
    brand: item.brand,
    primaryColor: item.primaryColor,
    sizeLabel: item.sizeLabel,
    fitLabel: item.fitLabel,
    status: item.status,
    notes: item.notes,
    purchaseDate: item.purchaseDate,
    purchasePrice: Number.isFinite(normalizedPurchasePrice) ? normalizedPurchasePrice : null,
    wearCount: item.wearCount,
    favorite: item.favorite,
    statusUpdatedAt: item.statusUpdatedAt,
    seasonTags: item.seasonTags,
    occasionTags: item.occasionTags,
    zoneId: item.zoneId,
    zone: item.zone,
    images: item.images.map((image) => ({
      url: image.url,
      storageKey: image.storageKey ?? "",
      filename: image.filename ?? "image",
      mimeType: image.mimeType ?? "image/jpeg",
      bytes: image.bytes ?? 0,
      width: image.width ?? undefined,
      height: image.height ?? undefined,
      source: image.source,
      isPrimary: image.isPrimary,
    })),
    attributes: item.attributes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

async function getClosetZones(userId: string): Promise<ClosetZoneOption[]> {
  return db.closetZone.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
    },
  });
}

function buildLaundrySummary(
  laundryItems: Array<{
    id: string;
    cleanedAt: Date | null;
    returnedAt: Date | null;
    batch: {
      id: string;
      name: string | null;
      serviceType: LaundryServiceType;
      vendorName: string | null;
      status: LaundryBatchStatus;
      sentAt: Date;
      expectedReturnAt: Date | null;
      actualReturnAt: Date | null;
      startedAt: Date;
      completedAt: Date | null;
    };
  }>,
): LaundryLinkageSummary | null {
  const latestLaundry = laundryItems[0];

  if (!latestLaundry) {
    return null;
  }

  const activeLaundry = laundryItems.find((laundryItem) => isLaundryBatchOpen(laundryItem.batch.status));

  return {
    totalBatches: laundryItems.length,
    activeBatch: activeLaundry
      ? {
          id: activeLaundry.batch.id,
          name: activeLaundry.batch.name,
          serviceType: activeLaundry.batch.serviceType,
          vendorName: activeLaundry.batch.vendorName,
          status: activeLaundry.batch.status,
          sentAt: activeLaundry.batch.sentAt,
          expectedReturnAt: activeLaundry.batch.expectedReturnAt,
        }
      : null,
    latestBatch: {
      id: latestLaundry.batch.id,
      name: latestLaundry.batch.name,
      serviceType: latestLaundry.batch.serviceType,
      vendorName: latestLaundry.batch.vendorName,
      status: latestLaundry.batch.status,
      sentAt: latestLaundry.batch.sentAt,
      expectedReturnAt: latestLaundry.batch.expectedReturnAt,
      actualReturnAt: latestLaundry.batch.actualReturnAt,
      completedAt: latestLaundry.batch.completedAt,
      cleanedAt: latestLaundry.cleanedAt,
      returnedAt: latestLaundry.returnedAt,
    },
  };
}

export async function getClosetPageData(
  userId: string,
): Promise<{ zones: ClosetZoneOption[]; items: EditableClothingItem[] }> {
  const [zones, items] = await Promise.all([
    getClosetZones(userId),
    db.clothingItem.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: clothingItemSelect,
    }),
  ]);

  return {
    zones,
    items: items.map(mapEditableClothingItem),
  };
}

export async function getClothingItemDetailData(
  userId: string,
  itemId: string,
): Promise<{
  item: EditableClothingItem | null;
  zones: ClosetZoneOption[];
  laundrySummary: LaundryLinkageSummary | null;
}> {
  const [zones, item, laundryItems] = await Promise.all([
    getClosetZones(userId),
    db.clothingItem.findFirst({
      where: {
        id: itemId,
        userId,
      },
      select: clothingItemSelect,
    }),
    db.laundryBatchItem.findMany({
      where: {
        clothingItemId: itemId,
        clothingItem: {
          userId,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        cleanedAt: true,
        returnedAt: true,
        batch: {
          select: {
            id: true,
            name: true,
            serviceType: true,
            vendorName: true,
            status: true,
            sentAt: true,
            expectedReturnAt: true,
            actualReturnAt: true,
            startedAt: true,
            completedAt: true,
          },
        },
      },
    }),
  ]);

  return {
    zones,
    item: item ? mapEditableClothingItem(item) : null,
    laundrySummary: buildLaundrySummary(laundryItems),
  };
}
