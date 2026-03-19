"use server";

import { Prisma, RecommendationSignal, RecommendationTargetType, WishlistStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  shoppingFeedbackSchema,
  normalizeWishlistItemValues,
  wishlistItemSchema,
  type ShoppingFeedbackValues,
  type WishlistItemValues,
} from "@/features/shopping-intelligence/schemas";

function revalidateShoppingViews() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shopping");
}

export async function saveWishlistItemAction(
  values: WishlistItemValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = wishlistItemSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeWishlistItemValues(parsed.data);

  try {
    if (normalized.id) {
      const existing = await db.wishlistItem.findFirst({
        where: {
          id: normalized.id,
          userId: user.id,
        },
        select: {
          id: true,
        },
      });

      if (!existing) {
        return errorResult("This wishlist item could not be found.");
      }

      await db.wishlistItem.update({
        where: { id: existing.id },
        data: {
          name: normalized.name,
          brand: normalized.brand ?? null,
          category: normalized.category,
          targetPrice:
            typeof normalized.targetPrice === "number"
              ? new Prisma.Decimal(normalized.targetPrice)
              : null,
          currentPrice:
            typeof normalized.currentPrice === "number"
              ? new Prisma.Decimal(normalized.currentPrice)
              : null,
          productUrl: normalized.productUrl ?? null,
          notes: normalized.notes ?? null,
          priority: normalized.priority,
          status: normalized.status,
        },
      });

      revalidateShoppingViews();
      return successResult("Wishlist item updated.");
    }

    await db.wishlistItem.create({
      data: {
        userId: user.id,
        name: normalized.name,
        brand: normalized.brand ?? null,
        category: normalized.category,
        targetPrice:
          typeof normalized.targetPrice === "number"
            ? new Prisma.Decimal(normalized.targetPrice)
            : null,
        currentPrice:
          typeof normalized.currentPrice === "number"
            ? new Prisma.Decimal(normalized.currentPrice)
            : null,
        productUrl: normalized.productUrl ?? null,
        notes: normalized.notes ?? null,
        priority: normalized.priority,
        status: normalized.status,
      },
    });

    revalidateShoppingViews();
    return successResult("Wishlist item added.");
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Wishlist item could not be saved.");
  }
}

export async function submitWishlistFeedbackAction(
  values: ShoppingFeedbackValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = shoppingFeedbackSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Feedback could not be saved.", parsed.error.flatten().fieldErrors);
  }

  try {
    const wishlistItem = await db.wishlistItem.findFirst({
      where: {
        id: parsed.data.wishlistItemId,
        userId: user.id,
      },
      select: {
        id: true,
      },
    });

    if (!wishlistItem) {
      return errorResult("This wishlist item could not be found.");
    }

    await db.recommendationFeedback.create({
      data: {
        userId: user.id,
        targetType: RecommendationTargetType.WISHLIST_ITEM,
        signal: parsed.data.signal,
        wishlistItemId: wishlistItem.id,
      },
    });

    if (parsed.data.signal === RecommendationSignal.BOUGHT) {
      await db.wishlistItem.update({
        where: { id: wishlistItem.id },
        data: {
          status: WishlistStatus.PURCHASED,
        },
      });
    }

    if (parsed.data.signal === RecommendationSignal.DISMISSED) {
      await db.wishlistItem.update({
        where: { id: wishlistItem.id },
        data: {
          status: WishlistStatus.DISMISSED,
        },
      });
    }

    revalidateShoppingViews();

    return successResult(
      parsed.data.signal === RecommendationSignal.BOUGHT
        ? "Wishlist item marked as purchased."
        : parsed.data.signal === RecommendationSignal.DISMISSED
          ? "Wishlist item dismissed."
          : "Wishlist feedback saved.",
    );
  } catch (error) {
    return errorResult(
      error instanceof Error ? error.message : "Feedback could not be saved.",
    );
  }
}
