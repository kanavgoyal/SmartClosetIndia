import {
  ClothingItemStatus,
  LaundryBatchStatus,
  type ClothingImageSource,
  type LaundryServiceType,
} from "@prisma/client";
import { db } from "@/lib/db";
import { getLaundryServiceTypeLabel, isLaundryBatchOpen } from "@/features/laundry/service";

export type LaundrySelectableItem = {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  primaryColor: string | null;
  status: ClothingItemStatus;
  imageUrl: string | null;
};

export type LaundryBatchSummary = {
  id: string;
  name: string | null;
  serviceType: LaundryServiceType;
  serviceTypeLabel: string;
  vendorName: string | null;
  status: LaundryBatchStatus;
  sentAt: Date;
  expectedReturnAt: Date | null;
  actualReturnAt: Date | null;
  notes: string | null;
  itemCount: number;
  delayed: boolean;
};

export type LaundryBatchDetail = LaundryBatchSummary & {
  items: Array<{
    id: string;
    clothingItemId: string;
    name: string;
    category: string;
    brand: string | null;
    primaryColor: string | null;
    imageUrl: string | null;
    currentStatus: ClothingItemStatus;
    statusBeforeService: ClothingItemStatus | null;
    statusAppliedOnSend: ClothingItemStatus | null;
    statusAfterReturn: ClothingItemStatus | null;
  }>;
};

function mapSelectableItem(item: {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  primaryColor: string | null;
  status: ClothingItemStatus;
  images: Array<{ url: string; source: ClothingImageSource }>;
}): LaundrySelectableItem {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    brand: item.brand,
    primaryColor: item.primaryColor,
    status: item.status,
    imageUrl: item.images[0]?.url ?? null,
  };
}

function isDelayed(batch: {
  status: LaundryBatchStatus;
  expectedReturnAt: Date | null;
}) {
  return Boolean(
    batch.expectedReturnAt &&
      batch.expectedReturnAt < new Date() &&
      batch.status !== LaundryBatchStatus.RETURNED &&
      batch.status !== LaundryBatchStatus.CANCELLED,
  );
}

function mapBatchSummary(batch: {
  id: string;
  name: string | null;
  serviceType: LaundryServiceType;
  vendorName: string | null;
  status: LaundryBatchStatus;
  sentAt: Date;
  expectedReturnAt: Date | null;
  actualReturnAt: Date | null;
  notes: string | null;
  items: Array<{ id: string }>;
}): LaundryBatchSummary {
  return {
    id: batch.id,
    name: batch.name,
    serviceType: batch.serviceType,
    serviceTypeLabel: getLaundryServiceTypeLabel(batch.serviceType),
    vendorName: batch.vendorName,
    status: batch.status,
    sentAt: batch.sentAt,
    expectedReturnAt: batch.expectedReturnAt,
    actualReturnAt: batch.actualReturnAt,
    notes: batch.notes,
    itemCount: batch.items.length,
    delayed: isDelayed(batch),
  };
}

export async function getLaundryDashboardData(userId: string): Promise<{
  selectableItems: LaundrySelectableItem[];
  batches: LaundryBatchSummary[];
}> {
  const [selectableItems, batches] = await Promise.all([
    db.clothingItem.findMany({
      where: {
        userId,
        status: {
          not: ClothingItemStatus.RETIRED,
        },
      },
      orderBy: [{ favorite: "desc" }, { category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        category: true,
        brand: true,
        primaryColor: true,
        status: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: {
            url: true,
            source: true,
          },
        },
      },
    }),
    db.laundryBatch.findMany({
      where: { userId },
      orderBy: [{ sentAt: "desc" }],
      select: {
        id: true,
        name: true,
        serviceType: true,
        vendorName: true,
        status: true,
        sentAt: true,
        expectedReturnAt: true,
        actualReturnAt: true,
        notes: true,
        items: {
          select: { id: true },
        },
      },
    }),
  ]);

  return {
    selectableItems: selectableItems.map(mapSelectableItem),
    batches: batches.map(mapBatchSummary),
  };
}

export async function getLaundryBatchDetailData(
  userId: string,
  batchId: string,
): Promise<{ batch: LaundryBatchDetail | null }> {
  const batch = await db.laundryBatch.findFirst({
    where: {
      id: batchId,
      userId,
    },
    select: {
      id: true,
      name: true,
      serviceType: true,
      vendorName: true,
      status: true,
      sentAt: true,
      expectedReturnAt: true,
      actualReturnAt: true,
      notes: true,
      items: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          clothingItemId: true,
          statusBeforeService: true,
          statusAppliedOnSend: true,
          statusAfterReturn: true,
          clothingItem: {
            select: {
              name: true,
              category: true,
              brand: true,
              primaryColor: true,
              status: true,
              images: {
                orderBy: { sortOrder: "asc" },
                take: 1,
                select: { url: true },
              },
            },
          },
        },
      },
    },
  });

  if (!batch) {
    return { batch: null };
  }

  return {
    batch: {
      ...mapBatchSummary(batch),
      items: batch.items.map((item) => ({
        id: item.id,
        clothingItemId: item.clothingItemId,
        name: item.clothingItem.name,
        category: item.clothingItem.category,
        brand: item.clothingItem.brand,
        primaryColor: item.clothingItem.primaryColor,
        imageUrl: item.clothingItem.images[0]?.url ?? null,
        currentStatus: item.clothingItem.status,
        statusBeforeService: item.statusBeforeService,
        statusAppliedOnSend: item.statusAppliedOnSend,
        statusAfterReturn: item.statusAfterReturn,
      })),
    },
  };
}

export function filterLaundryBatchesByView<T extends { status: LaundryBatchStatus }>(
  batches: T[],
  view: "active" | "completed" | "all",
) {
  if (view === "all") {
    return batches;
  }

  if (view === "active") {
    return batches.filter((batch) => isLaundryBatchOpen(batch.status));
  }

  return batches.filter((batch) => !isLaundryBatchOpen(batch.status));
}
