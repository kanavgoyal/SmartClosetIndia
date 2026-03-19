"use server";

import type { FieldErrors } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { evaluateLook } from "@/features/outfit-review/engine";
import { getLookPhotoAnalysisProvider } from "@/features/outfit-review/photo-provider";
import {
  lookReviewFormSchema,
  normalizeLookReviewFormValues,
  type LookReviewFormValues,
} from "@/features/outfit-review/schemas";
import type { LookPhotoAnalysisResult, LookReviewResult } from "@/features/outfit-review/types";

export type EvaluateLookActionResult =
  | {
      success: true;
      message: string;
      evaluation: LookReviewResult;
    }
  | {
      success: false;
      message: string;
      fieldErrors?: FieldErrors;
    };

export async function evaluateLookAction(
  values: LookReviewFormValues,
): Promise<EvaluateLookActionResult> {
  const user = await requireCurrentUser();
  const parsed = lookReviewFormSchema.safeParse(values);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const normalized = normalizeLookReviewFormValues(parsed.data);
  const [selectedItems, userProfile] = await Promise.all([
    db.clothingItem.findMany({
      where: {
        userId: user.id,
        id: { in: normalized.itemIds },
      },
      select: {
        id: true,
        name: true,
        category: true,
        status: true,
        brand: true,
        primaryColor: true,
        favorite: true,
        occasionTags: true,
        attributes: {
          select: {
            pattern: true,
          },
        },
      },
    }),
    db.user.findUnique({
      where: { id: user.id },
      select: {
        preferences: {
          select: {
            aiImageAnalysisConsent: true,
          },
        },
      },
    }),
  ]);

  if (selectedItems.length !== normalized.itemIds.length) {
    return {
      success: false,
      message: "One or more selected wardrobe items could not be found.",
      fieldErrors: {
        itemIds: ["Refresh the page and select the look again."],
      },
    };
  }

  let photoAnalysis: LookPhotoAnalysisResult | null = null;

  if (normalized.photoMetadata) {
    if (!userProfile?.preferences?.aiImageAnalysisConsent) {
      photoAnalysis = {
        status: "unsupported",
        notes: ["Image analysis requires consent in settings before it can be used."],
        provider: "consent-gated",
      };
    } else {
      photoAnalysis = await getLookPhotoAnalysisProvider().analyzeLookPhoto({
        photo: normalized.photoMetadata,
      });
    }
  }

  const itemsById = new Map(selectedItems.map((item) => [item.id, item]));
  const orderedItems = normalized.itemIds
    .map((itemId) => itemsById.get(itemId))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      status: item.status,
      brand: item.brand,
      primaryColor: item.primaryColor,
      pattern: item.attributes?.pattern ?? null,
      favorite: item.favorite,
      occasionTags: item.occasionTags,
      imageUrl: null,
    }));

  return {
    success: true,
    message: "Look review ready.",
    evaluation: evaluateLook({
      occasion: normalized.occasion,
      items: orderedItems,
      photoAnalysis,
    }),
  };
}
