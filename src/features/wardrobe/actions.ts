"use server";

import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getImageStorageProvider } from "@/lib/storage";
import {
  clothingItemFormSchema,
  normalizeClothingItemFormValues,
  type ClothingItemFormValues,
} from "@/features/wardrobe/schemas";
import {
  canTransitionClothingItemStatus,
  getClothingItemStatusLabel,
} from "@/features/wardrobe/status";
import {
  createClothingItemAggregate,
  updateClothingItemAggregate,
} from "@/features/wardrobe/service";

const wardrobeRoute = "/dashboard/closet";

async function findOwnedClothingItem<TSelect extends object>(
  userId: string,
  itemId: string,
  select: TSelect,
) {
  return db.clothingItem.findFirst({
    where: {
      id: itemId,
      userId,
    },
    select,
  });
}

function buildStatusTransitionErrorMessage(currentStatus: string, nextStatus: string) {
  return `Cannot move item from ${getClothingItemStatusLabel(currentStatus)} to ${getClothingItemStatusLabel(
    nextStatus,
  )}.`;
}

function revalidateWardrobePaths(itemId?: string) {
  revalidatePath(wardrobeRoute);

  if (itemId) {
    revalidatePath(`${wardrobeRoute}/${itemId}`);
  }
}

function buildClothingItemAggregateInput(
  userId: string,
  values: ReturnType<typeof normalizeClothingItemFormValues>,
  statusUpdatedAt?: Date,
) {
  return {
    userId,
    name: values.name,
    category: values.category,
    subcategory: values.subcategory,
    brand: values.brand,
    primaryColor: values.color,
    pattern: values.pattern,
    fabric: values.fabric,
    sizeLabel: values.size,
    fitLabel: values.fit,
    occasion: values.occasion,
    season: values.season,
    notes: values.notes,
    careNotes: values.careNotes,
    purchasePrice: values.price,
    purchaseDate: values.purchaseDate,
    status: values.status,
    statusUpdatedAt,
    zoneId: values.zoneId,
    zoneName: values.zoneName,
    zoneType: values.zoneType,
    imageUrls: values.images,
  };
}

export async function saveClothingItemAction(
  values: ClothingItemFormValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = clothingItemFormSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeClothingItemFormValues(parsed.data);

  if (normalized.id) {
    const existingItem = await findOwnedClothingItem(user.id, normalized.id, {
      id: true,
      status: true,
    });

    if (!existingItem) {
      return errorResult("This item could not be found.");
    }

    if (
      existingItem.status !== normalized.status &&
      !canTransitionClothingItemStatus(existingItem.status, normalized.status)
    ) {
      return errorResult(buildStatusTransitionErrorMessage(existingItem.status, normalized.status), {
        status: [buildStatusTransitionErrorMessage(existingItem.status, normalized.status)],
      });
    }

    const aggregateInput = buildClothingItemAggregateInput(
      user.id,
      normalized,
      existingItem.status !== normalized.status ? new Date() : undefined,
    );
    await updateClothingItemAggregate(normalized.id, aggregateInput);

    revalidateWardrobePaths(normalized.id);
    return successResult("Clothing item updated.");
  }

  const aggregateInput = buildClothingItemAggregateInput(user.id, normalized);
  await createClothingItemAggregate(aggregateInput);

  revalidateWardrobePaths();
  return successResult("Clothing item added.");
}

export async function setClothingItemFavoriteAction(
  itemId: string,
  favorite: boolean,
): Promise<ActionResult> {
  const user = await requireCurrentUser();

  const existingItem = await findOwnedClothingItem(user.id, itemId, { id: true });

  if (!existingItem) {
    return errorResult("This item could not be found.");
  }

  await db.clothingItem.update({
    where: { id: itemId },
    data: { favorite },
  });

  revalidateWardrobePaths(itemId);
  return successResult(favorite ? "Item added to favorites." : "Item removed from favorites.");
}

export async function archiveClothingItemAction(itemId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();

  const existingItem = await findOwnedClothingItem(user.id, itemId, {
    id: true,
    status: true,
  });

  if (!existingItem) {
    return errorResult("This item could not be found.");
  }

  if (!canTransitionClothingItemStatus(existingItem.status, "RETIRED")) {
    return errorResult(buildStatusTransitionErrorMessage(existingItem.status, "RETIRED"));
  }

  await db.clothingItem.update({
    where: { id: itemId },
    data: {
      status: "RETIRED",
      statusUpdatedAt: new Date(),
    },
  });

  revalidateWardrobePaths(itemId);
  return successResult("Item retired from active wardrobe.");
}

export async function deleteClothingItemAction(itemId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();

  const existingItem = await findOwnedClothingItem(user.id, itemId, {
    id: true,
    images: {
      select: {
        storageKey: true,
      },
    },
  });

  if (!existingItem) {
    return errorResult("This item could not be found.");
  }

  await db.clothingItem.delete({
    where: { id: itemId },
  });

  const storageKeys = existingItem.images
    .map((image) => image.storageKey)
    .filter((storageKey): storageKey is string => Boolean(storageKey));

  if (storageKeys.length) {
    const provider = getImageStorageProvider();
    await Promise.allSettled(
      storageKeys.map((storageKey) =>
        provider.deleteObject({
          userId: user.id,
          storageKey,
        }),
      ),
    );
  }

  revalidateWardrobePaths(itemId);
  return successResult("Item deleted from wardrobe.");
}
