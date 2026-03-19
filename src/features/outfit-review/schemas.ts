import { z } from "zod";
import { occasionOptions } from "@/features/wardrobe/constants";

export const lookPhotoMetadataSchema = z.object({
  filename: z.string().min(1).max(255),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().positive().max(5 * 1024 * 1024),
});

export const lookReviewFormSchema = z.object({
  occasion: z.enum(occasionOptions).optional().or(z.literal("")),
  itemIds: z.array(z.string().min(1)).min(2, "Select at least two wardrobe items.").max(8),
  photoMetadata: lookPhotoMetadataSchema.optional(),
});

export type LookReviewFormValues = z.infer<typeof lookReviewFormSchema>;

export function normalizeLookReviewFormValues(values: LookReviewFormValues) {
  return {
    occasion: values.occasion || null,
    itemIds: values.itemIds,
    photoMetadata: values.photoMetadata,
  };
}

export function validateLookPhotoFile(file: Pick<File, "type" | "size">) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    return "Use a JPG, PNG, or WebP image for look review.";
  }

  if (file.size > 5 * 1024 * 1024) {
    return "Look photos must be 5 MB or smaller.";
  }

  return null;
}
