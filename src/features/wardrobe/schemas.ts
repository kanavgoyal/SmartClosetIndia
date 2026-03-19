import { z } from "zod";
import {
  ClosetCategory,
  ClothingItemStatus,
  ClosetZoneType,
} from "@prisma/client";
import {
  closetZoneTypeOptions,
  fitOptions,
  occasionOptions,
  seasonOptions,
} from "@/features/wardrobe/constants";
import { uploadedWardrobeImageSchema } from "@/features/wardrobe/upload";

function isValidDateString(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  return !Number.isNaN(new Date(value).getTime());
}

export const clothingItemFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters.").max(100, "Name is too long."),
  category: z.nativeEnum(ClosetCategory),
  subcategory: z.string().max(60, "Subcategory is too long.").optional().or(z.literal("")),
  brand: z.string().max(80, "Brand is too long.").optional().or(z.literal("")),
  color: z.string().max(40, "Color is too long.").optional().or(z.literal("")),
  pattern: z.string().max(40, "Pattern is too long.").optional().or(z.literal("")),
  fabric: z.string().max(60, "Fabric is too long.").optional().or(z.literal("")),
  size: z.string().max(30, "Size is too long.").optional().or(z.literal("")),
  fit: z.enum(fitOptions).optional().or(z.literal("")),
  occasion: z.enum(occasionOptions).optional().or(z.literal("")),
  season: z.enum(seasonOptions).optional().or(z.literal("")),
  notes: z.string().max(500, "Notes are too long.").optional().or(z.literal("")),
  careNotes: z.string().max(300, "Care notes are too long.").optional().or(z.literal("")),
  price: z
    .union([
      z.literal(""),
      z.coerce.number().positive("Price must be positive."),
    ])
    .optional(),
  purchaseDate: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || isValidDateString(value), "Purchase date must be a valid date."),
  status: z.nativeEnum(ClothingItemStatus),
  zoneId: z.string().optional().or(z.literal("")),
  zoneName: z.string().max(80, "Closet zone name is too long.").optional().or(z.literal("")),
  zoneType: z.nativeEnum(ClosetZoneType).optional(),
  images: z.array(uploadedWardrobeImageSchema).max(6, "Upload up to 6 images."),
}).superRefine((data, ctx) => {
  if (!data.zoneId && !data.zoneName) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["zoneName"],
      message: "Choose an existing closet zone or enter a new one.",
    });
  }
});

export type ClothingItemFormValues = z.infer<typeof clothingItemFormSchema>;

export function normalizeClothingItemFormValues(values: ClothingItemFormValues) {
  return {
    ...values,
    subcategory: values.subcategory || undefined,
    brand: values.brand || undefined,
    color: values.color || undefined,
    pattern: values.pattern || undefined,
    fabric: values.fabric || undefined,
    size: values.size || undefined,
    fit: values.fit || undefined,
    occasion: values.occasion || undefined,
    season: values.season || undefined,
    notes: values.notes || undefined,
    careNotes: values.careNotes || undefined,
    price: values.price === "" ? undefined : values.price,
    purchaseDate: values.purchaseDate ? new Date(values.purchaseDate) : undefined,
    zoneId: values.zoneId || undefined,
    zoneName: values.zoneName || undefined,
    zoneType: values.zoneType ?? closetZoneTypeOptions[0],
    images: values.images,
  };
}
