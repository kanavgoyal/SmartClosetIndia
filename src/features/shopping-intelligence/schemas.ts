import {
  ClosetCategory,
  RecommendationSignal,
  WishlistPriority,
  WishlistStatus,
} from "@prisma/client";
import { z } from "zod";

export const wishlistItemSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120, "Name is too long."),
  brand: z.string().trim().max(80, "Brand is too long.").optional().or(z.literal("")),
  category: z.nativeEnum(ClosetCategory).nullable().optional(),
  targetPrice: z.union([z.literal(""), z.coerce.number().positive("Target price must be positive.")]).optional(),
  currentPrice: z.union([z.literal(""), z.coerce.number().positive("Current price must be positive.")]).optional(),
  productUrl: z.string().url("Enter a valid product URL.").optional().or(z.literal("")),
  notes: z.string().trim().max(400, "Notes are too long.").optional().or(z.literal("")),
  priority: z.nativeEnum(WishlistPriority).default(WishlistPriority.MEDIUM),
  status: z.nativeEnum(WishlistStatus).default(WishlistStatus.ACTIVE),
});

export type WishlistItemValues = z.infer<typeof wishlistItemSchema>;

export const shoppingFeedbackSchema = z.object({
  wishlistItemId: z.string().min(1, "Wishlist item is required."),
  signal: z.enum([
    RecommendationSignal.LIKE,
    RecommendationSignal.DISLIKE,
    RecommendationSignal.BOUGHT,
    RecommendationSignal.DISMISSED,
  ]),
});

export type ShoppingFeedbackValues = z.infer<typeof shoppingFeedbackSchema>;

export function normalizeWishlistItemValues(values: WishlistItemValues) {
  return {
    ...values,
    brand: values.brand || undefined,
    targetPrice: values.targetPrice === "" ? undefined : values.targetPrice,
    currentPrice: values.currentPrice === "" ? undefined : values.currentPrice,
    productUrl: values.productUrl || undefined,
    notes: values.notes || undefined,
    category: values.category ?? null,
  };
}
