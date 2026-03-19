"use server";

import { RecommendationSignal, RecommendationTargetType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getOutfitItemRole } from "@/features/outfits/utils";
import type { RecommendationDisplay } from "@/features/recommendations/types";

type RecommendationFeedbackPayload = {
  recommendation: RecommendationDisplay;
  signal: "like" | "dislike";
};

type RecommendationSavePayload = {
  recommendation: RecommendationDisplay;
};

type RecommendationWearPayload = {
  recommendation: RecommendationDisplay;
};

function revalidateRecommendationViews(outfitId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/insights");
  revalidatePath("/dashboard/outfits");

  if (outfitId) {
    revalidatePath(`/dashboard/outfits/${outfitId}`);
  }
}

async function logRecommendationFeedback(
  userId: string,
  recommendation: RecommendationDisplay,
  signal: RecommendationSignal,
) {
  await db.recommendationFeedback.create({
    data: {
      userId,
      targetType: RecommendationTargetType.OUTFIT,
      signal,
      outfitId: recommendation.sourceOutfitId,
      score: recommendation.confidenceScore,
      reason: recommendation.reasons.join(" | "),
    },
  });
}

async function validateRecommendationItems(userId: string, recommendation: RecommendationDisplay) {
  const items = await db.clothingItem.findMany({
    where: {
      userId,
      id: { in: recommendation.itemIds },
    },
    select: {
      id: true,
      category: true,
    },
  });

  if (items.length !== recommendation.itemIds.length) {
    return null;
  }

  const itemMap = new Map(items.map((item) => [item.id, item]));

  return recommendation.itemIds.map((itemId) => itemMap.get(itemId)).filter(Boolean);
}

export async function submitRecommendationFeedbackAction(
  payload: RecommendationFeedbackPayload,
): Promise<ActionResult> {
  const user = await requireCurrentUser();

  await logRecommendationFeedback(
    user.id,
    payload.recommendation,
    payload.signal === "like" ? RecommendationSignal.LIKE : RecommendationSignal.DISLIKE,
  );

  revalidateRecommendationViews(payload.recommendation.sourceOutfitId ?? undefined);
  return successResult(payload.signal === "like" ? "Recommendation liked." : "Recommendation disliked.");
}

export async function saveRecommendationAsOutfitAction(
  payload: RecommendationSavePayload,
): Promise<ActionResult> {
  const user = await requireCurrentUser();

  if (payload.recommendation.sourceOutfitId) {
    return successResult("This recommendation is already saved as an outfit.");
  }

  const items = await validateRecommendationItems(user.id, payload.recommendation);

  if (!items) {
    return errorResult("One or more recommended items are no longer available.");
  }

  const outfit = await db.outfit.create({
    data: {
      userId: user.id,
      name: payload.recommendation.name,
      occasion: payload.recommendation.occasion,
      notes: payload.recommendation.reasons.join(" "),
      items: {
        create: items.map((item, index) => ({
          clothingItemId: item!.id,
          role: getOutfitItemRole(item!.category),
          sortOrder: index,
        })),
      },
    },
  });

  await logRecommendationFeedback(user.id, payload.recommendation, RecommendationSignal.SAVED);

  revalidateRecommendationViews(outfit.id);
  return successResult("Recommendation saved as an outfit.");
}

export async function wearRecommendedOutfitAction(
  payload: RecommendationWearPayload,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const wornAt = new Date();

  if (payload.recommendation.sourceOutfitId) {
    const outfit = await db.outfit.findFirst({
      where: {
        id: payload.recommendation.sourceOutfitId,
        userId: user.id,
      },
      select: {
        id: true,
        items: {
          select: {
            clothingItemId: true,
          },
        },
      },
    });

    if (!outfit) {
      return errorResult("This outfit could not be found.");
    }

    await db.$transaction([
      db.outfit.update({
        where: { id: outfit.id },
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

    revalidateRecommendationViews(outfit.id);
    return successResult("Outfit marked as worn.");
  }

  const items = await validateRecommendationItems(user.id, payload.recommendation);

  if (!items) {
    return errorResult("One or more recommended items are no longer available.");
  }

  await db.$transaction(
    items.map((item) =>
      db.clothingItem.update({
        where: { id: item!.id },
        data: {
          wearCount: {
            increment: 1,
          },
          lastWornAt: wornAt,
        },
      }),
    ),
  );

  await logRecommendationFeedback(user.id, payload.recommendation, RecommendationSignal.SAVED);
  revalidateRecommendationViews();
  return successResult("Recommendation marked as worn.");
}
