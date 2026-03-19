"use server";

import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  normalizeOutfitFormValues,
  outfitFormSchema,
  type OutfitFormValues,
} from "@/features/outfits/schemas";
import { getOutfitItemRole } from "@/features/outfits/utils";

const outfitRoute = "/dashboard/outfits";

function revalidateOutfitPaths() {
  revalidatePath(outfitRoute);
}

function revalidateOutfitDetailPath(outfitId: string) {
  revalidateOutfitPaths();
  revalidatePath(`${outfitRoute}/${outfitId}`);
}

async function findOwnedOutfit<TSelect extends object>(
  userId: string,
  outfitId: string,
  select: TSelect,
) {
  return db.outfit.findFirst({
    where: {
      id: outfitId,
      userId,
    },
    select,
  });
}

function buildDuplicateName(name: string) {
  return name.endsWith(" Copy") ? `${name} 2` : `${name} Copy`;
}

export async function saveOutfitAction(values: OutfitFormValues): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = outfitFormSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeOutfitFormValues(parsed.data);
  const selectedItems = await db.clothingItem.findMany({
    where: {
      userId: user.id,
      id: { in: normalized.itemIds },
    },
    select: {
      id: true,
      category: true,
    },
  });

  if (selectedItems.length !== normalized.itemIds.length) {
    return errorResult("One or more selected wardrobe items are no longer available.", {
      itemIds: ["Refresh the page and reselect the outfit items."],
    });
  }

  const itemsById = new Map(selectedItems.map((item) => [item.id, item]));
  const orderedItems = normalized.itemIds.map((itemId) => itemsById.get(itemId)).filter(Boolean);

  if (normalized.id) {
    const existingOutfit = await findOwnedOutfit(user.id, normalized.id, { id: true });

    if (!existingOutfit) {
      return errorResult("This outfit could not be found.");
    }

    await db.outfit.update({
      where: { id: normalized.id },
      data: {
        name: normalized.name,
        occasion: normalized.occasion,
        notes: normalized.notes,
        items: {
          deleteMany: {},
          create: orderedItems.map((item, index) => ({
            clothingItemId: item!.id,
            role: getOutfitItemRole(item!.category),
            sortOrder: index,
          })),
        },
      },
    });

    revalidateOutfitPaths();
    return successResult("Outfit updated.");
  }

  await db.outfit.create({
    data: {
      userId: user.id,
      name: normalized.name,
      occasion: normalized.occasion,
      notes: normalized.notes,
      items: {
        create: orderedItems.map((item, index) => ({
          clothingItemId: item!.id,
          role: getOutfitItemRole(item!.category),
          sortOrder: index,
        })),
      },
    },
  });

  revalidateOutfitPaths();
  return successResult("Outfit created.");
}

export async function duplicateOutfitAction(outfitId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const outfit = await findOwnedOutfit(user.id, outfitId, {
    id: true,
    name: true,
    occasion: true,
    notes: true,
    items: {
      orderBy: { sortOrder: "asc" },
      select: {
        clothingItemId: true,
        role: true,
        sortOrder: true,
      },
    },
  });

  if (!outfit) {
    return errorResult("This outfit could not be found.");
  }

  await db.outfit.create({
    data: {
      userId: user.id,
      name: buildDuplicateName(outfit.name),
      occasion: outfit.occasion,
      notes: outfit.notes,
      isFavorite: false,
      items: {
        create: outfit.items.map((item) => ({
          clothingItemId: item.clothingItemId,
          role: item.role,
          sortOrder: item.sortOrder,
        })),
      },
    },
  });

  revalidateOutfitPaths();
  return successResult("Outfit duplicated.");
}

export async function setOutfitFavoriteAction(
  outfitId: string,
  favorite: boolean,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const outfit = await findOwnedOutfit(user.id, outfitId, { id: true });

  if (!outfit) {
    return errorResult("This outfit could not be found.");
  }

  await db.outfit.update({
    where: { id: outfitId },
    data: { isFavorite: favorite },
  });

  revalidateOutfitDetailPath(outfitId);
  return successResult(favorite ? "Outfit added to favorites." : "Outfit removed from favorites.");
}

export async function markOutfitWornAction(outfitId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const outfit = await findOwnedOutfit(user.id, outfitId, {
    id: true,
    items: {
      select: {
        clothingItemId: true,
      },
    },
  });

  if (!outfit) {
    return errorResult("This outfit could not be found.");
  }

  const wornAt = new Date();

  await db.$transaction([
    db.outfit.update({
      where: { id: outfitId },
      data: { wornAt },
    }),
    ...outfit.items.map((item) =>
      db.clothingItem.update({
        where: { id: item.clothingItemId },
        data: {
          wearCount: {
            increment: 1,
          },
          lastWornAt: wornAt,
        },
      }),
    ),
  ]);

  revalidateOutfitDetailPath(outfitId);
  return successResult("Outfit marked as worn.");
}

export async function deleteOutfitAction(outfitId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const outfit = await findOwnedOutfit(user.id, outfitId, { id: true });

  if (!outfit) {
    return errorResult("This outfit could not be found.");
  }

  await db.outfit.delete({
    where: { id: outfitId },
  });

  revalidateOutfitDetailPath(outfitId);
  return successResult("Outfit deleted.");
}
