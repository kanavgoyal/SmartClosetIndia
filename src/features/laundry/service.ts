import {
  ClothingItemStatus,
  LaundryBatchStatus,
  LaundryServiceType,
} from "@prisma/client";
import {
  canTransitionClothingItemStatus,
  getClothingItemStatusLabel,
} from "@/features/wardrobe/status";
import type {
  CancelLaundryBatchInput,
  CompleteLaundryBatchInput,
  CreateLaundryBatchInput,
  UpdateLaundryBatchStatusInput,
} from "@/features/laundry/types";
import { db } from "@/lib/db";

type DbLike = {
  $transaction: typeof db.$transaction;
  clothingItem: Pick<typeof db.clothingItem, "findMany" | "update">;
  laundryBatch: Pick<typeof db.laundryBatch, "create" | "findFirst" | "update">;
  laundryBatchItem: Pick<typeof db.laundryBatchItem, "update">;
};

const activeLaundryStatuses = new Set<LaundryBatchStatus>([
  LaundryBatchStatus.ACTIVE,
  LaundryBatchStatus.WASHING,
  LaundryBatchStatus.DRYING,
  LaundryBatchStatus.SENT,
  LaundryBatchStatus.IN_SERVICE,
  LaundryBatchStatus.READY_FOR_RETURN,
]);

export function getLaundryServiceTypeLabel(serviceType: LaundryServiceType) {
  switch (serviceType) {
    case LaundryServiceType.DRY_CLEAN:
      return "Dry clean";
    case LaundryServiceType.IRONING:
      return "Ironing";
    case LaundryServiceType.ALTERATION:
      return "Alteration";
    case LaundryServiceType.LAUNDRY:
    default:
      return "Laundry";
  }
}

export function getClothingItemStatusForLaundryService(serviceType: LaundryServiceType) {
  switch (serviceType) {
    case LaundryServiceType.DRY_CLEAN:
      return ClothingItemStatus.IN_DRY_CLEAN;
    case LaundryServiceType.IRONING:
      return ClothingItemStatus.IN_IRONING;
    case LaundryServiceType.ALTERATION:
      return ClothingItemStatus.IN_ALTERATION;
    case LaundryServiceType.LAUNDRY:
    default:
      return ClothingItemStatus.IN_LAUNDRY;
  }
}

export function isLaundryBatchOpen(status: LaundryBatchStatus) {
  return activeLaundryStatuses.has(status);
}

function uniqueItemIds(itemIds: string[]) {
  return [...new Set(itemIds)];
}

function assertExpectedReturnDate(sentAt: Date, expectedReturnAt?: Date) {
  if (expectedReturnAt && expectedReturnAt < sentAt) {
    throw new Error("Expected return date must be on or after the sent date.");
  }
}

function assertStatusTransition(currentStatus: ClothingItemStatus, nextStatus: ClothingItemStatus) {
  if (!canTransitionClothingItemStatus(currentStatus, nextStatus)) {
    throw new Error(
      `Cannot move item from ${getClothingItemStatusLabel(currentStatus)} to ${getClothingItemStatusLabel(nextStatus)}.`,
    );
  }
}

export async function createLaundryBatch(input: CreateLaundryBatchInput, client: DbLike = db) {
  const itemIds = uniqueItemIds(input.itemIds);

  if (!itemIds.length) {
    throw new Error("Select at least one clothing item for the batch.");
  }

  const sentAt = input.sentAt ?? new Date();
  assertExpectedReturnDate(sentAt, input.expectedReturnAt);

  const items = await client.clothingItem.findMany({
    where: {
      userId: input.userId,
      id: { in: itemIds },
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (items.length !== itemIds.length) {
    throw new Error("One or more clothing items could not be found.");
  }

  const nextStatus = getClothingItemStatusForLaundryService(input.serviceType);
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const orderedItems = itemIds.map((itemId) => itemsById.get(itemId)!);

  for (const item of orderedItems) {
    assertStatusTransition(item.status, nextStatus);
  }

  return client.$transaction(async (tx) => {
    const batch = await tx.laundryBatch.create({
      data: {
        userId: input.userId,
        name: input.name,
        serviceType: input.serviceType,
        vendorName: input.vendorName,
        status: LaundryBatchStatus.SENT,
        sentAt,
        expectedReturnAt: input.expectedReturnAt,
        startedAt: sentAt,
        notes: input.notes,
        items: {
          create: orderedItems.map((item) => ({
            clothingItemId: item.id,
            statusBeforeService: item.status,
            statusAppliedOnSend: nextStatus,
          })),
        },
      },
      select: {
        id: true,
        status: true,
        serviceType: true,
      },
    });

    await Promise.all(
      orderedItems.map((item) =>
        tx.clothingItem.update({
          where: { id: item.id },
          data: {
            status: nextStatus,
            statusUpdatedAt: sentAt,
          },
        }),
      ),
    );

    return batch;
  });
}

export async function updateLaundryBatchStatus(
  input: UpdateLaundryBatchStatusInput,
  client: DbLike = db,
) {
  const batch = await client.laundryBatch.findFirst({
    where: {
      id: input.batchId,
      userId: input.userId,
    },
    select: {
      id: true,
      status: true,
      sentAt: true,
    },
  });

  if (!batch) {
    throw new Error("This laundry batch could not be found.");
  }

  if (
    input.status === LaundryBatchStatus.RETURNED ||
    input.status === LaundryBatchStatus.CANCELLED
  ) {
    throw new Error("Use the dedicated complete or cancel lifecycle helpers for this batch update.");
  }

  assertExpectedReturnDate(batch.sentAt, input.expectedReturnAt ?? undefined);

  return client.laundryBatch.update({
    where: { id: input.batchId },
    data: {
      status: input.status,
      expectedReturnAt: input.expectedReturnAt ?? undefined,
      notes: input.notes ?? undefined,
    },
    select: {
      id: true,
      status: true,
      expectedReturnAt: true,
    },
  });
}

export async function completeLaundryBatch(
  input: CompleteLaundryBatchInput,
  client: DbLike = db,
) {
  const actualReturnAt = input.actualReturnAt ?? new Date();
  const returnItemStatus = input.returnItemStatus ?? ClothingItemStatus.AVAILABLE;

  const batch = await client.laundryBatch.findFirst({
    where: {
      id: input.batchId,
      userId: input.userId,
    },
    select: {
      id: true,
      serviceType: true,
      status: true,
      items: {
        select: {
          id: true,
          clothingItemId: true,
          statusBeforeService: true,
          clothingItem: {
            select: {
              status: true,
            },
          },
        },
      },
    },
  });

  if (!batch) {
    throw new Error("This laundry batch could not be found.");
  }

  if (!isLaundryBatchOpen(batch.status) && batch.status !== LaundryBatchStatus.COMPLETED) {
    throw new Error("This laundry batch is already closed.");
  }

  for (const item of batch.items) {
    assertStatusTransition(item.clothingItem.status, returnItemStatus);
  }

  return client.$transaction(async (tx) => {
    const updatedBatch = await tx.laundryBatch.update({
      where: { id: input.batchId },
      data: {
        status: LaundryBatchStatus.RETURNED,
        actualReturnAt,
        completedAt: actualReturnAt,
        notes: input.notes ?? undefined,
      },
      select: {
        id: true,
        status: true,
        actualReturnAt: true,
      },
    });

    await Promise.all(
      batch.items.map((item) =>
        tx.laundryBatchItem.update({
          where: { id: item.id },
          data: {
            cleanedAt: actualReturnAt,
            returnedAt: actualReturnAt,
            statusAfterReturn: returnItemStatus,
          },
        }),
      ),
    );

    await Promise.all(
      batch.items.map((item) =>
        tx.clothingItem.update({
          where: { id: item.clothingItemId },
          data: {
            status: returnItemStatus,
            statusUpdatedAt: actualReturnAt,
          },
        }),
      ),
    );

    return updatedBatch;
  });
}

export async function cancelLaundryBatch(
  input: CancelLaundryBatchInput,
  client: DbLike = db,
) {
  const batch = await client.laundryBatch.findFirst({
    where: {
      id: input.batchId,
      userId: input.userId,
    },
    select: {
      id: true,
      status: true,
      items: {
        select: {
          id: true,
          clothingItemId: true,
          statusBeforeService: true,
          clothingItem: {
            select: {
              status: true,
            },
          },
        },
      },
    },
  });

  if (!batch) {
    throw new Error("This laundry batch could not be found.");
  }

  if (!isLaundryBatchOpen(batch.status)) {
    throw new Error("Only open laundry batches can be cancelled.");
  }

  for (const item of batch.items) {
    const fallbackStatus = item.statusBeforeService ?? ClothingItemStatus.AVAILABLE;
    assertStatusTransition(item.clothingItem.status, fallbackStatus);
  }

  return client.$transaction(async (tx) => {
    const updatedBatch = await tx.laundryBatch.update({
      where: { id: input.batchId },
      data: {
        status: LaundryBatchStatus.CANCELLED,
        notes: input.notes ?? undefined,
      },
      select: {
        id: true,
        status: true,
      },
    });

    await Promise.all(
      batch.items.map((item) => {
        const fallbackStatus = item.statusBeforeService ?? ClothingItemStatus.AVAILABLE;
        return tx.clothingItem.update({
          where: { id: item.clothingItemId },
          data: {
            status: fallbackStatus,
            statusUpdatedAt: new Date(),
          },
        });
      }),
    );

    return updatedBatch;
  });
}
