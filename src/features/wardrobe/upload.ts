import { z } from "zod";
import { ClothingImageSource } from "@prisma/client";
import { env } from "@/lib/env";
import { imageUploadMimeTypes } from "@/lib/storage/types";

export const maxWardrobeImageBytes = env.WARDROBE_IMAGE_MAX_BYTES;
const storageKeyPattern = /^uploads\/wardrobe\/[a-z0-9_-]+\/[a-zA-Z0-9._-]+$/;

export const uploadedWardrobeImageSchema = z.object({
  url: z.string().url("Image URL is invalid."),
  storageKey: z.string().max(255, "Image storage key is too long.").optional().or(z.literal("")),
  filename: z.string().min(1, "Image filename is required.").max(255, "Filename is too long."),
  mimeType: z
    .string()
    .refine((value) => imageUploadMimeTypes.includes(value as (typeof imageUploadMimeTypes)[number]), {
      message: "Unsupported image type.",
    }),
  bytes: z.number().int().positive().max(maxWardrobeImageBytes, "Image exceeds the size limit."),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  source: z.nativeEnum(ClothingImageSource).default(ClothingImageSource.USER_UPLOAD),
  isPrimary: z.boolean().optional(),
});

export const wardrobeImageDeletionSchema = z.object({
  storageKey: z
    .string()
    .trim()
    .min(1, "Storage key is required.")
    .max(255, "Storage key is too long.")
    .regex(storageKeyPattern, "Storage key is invalid."),
});

export type UploadedWardrobeImage = z.infer<typeof uploadedWardrobeImageSchema>;
export type WardrobeImageDeletionValues = z.infer<typeof wardrobeImageDeletionSchema>;

export function validateWardrobeImageFile(file: { type: string; size: number; name?: string }) {
  if (!imageUploadMimeTypes.includes(file.type as (typeof imageUploadMimeTypes)[number])) {
    return "Upload a JPG, PNG, or WebP image.";
  }

  if (file.size > maxWardrobeImageBytes) {
    return `Image must be ${Math.floor(maxWardrobeImageBytes / (1024 * 1024))} MB or smaller.`;
  }

  if (!file.name?.trim()) {
    return "Image filename is required.";
  }

  if (file.name.trim().length > 255) {
    return "Image filename is too long.";
  }

  return null;
}
