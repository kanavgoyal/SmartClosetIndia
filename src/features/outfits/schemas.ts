import { z } from "zod";
import { occasionOptions } from "@/features/wardrobe/constants";

export const outfitFormSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(2, "Outfit name must be at least 2 characters.")
    .max(80, "Outfit name is too long."),
  occasion: z.enum(occasionOptions).optional().or(z.literal("")),
  notes: z.string().max(500, "Notes are too long.").optional().or(z.literal("")),
  itemIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one wardrobe item.")
    .max(12, "Keep outfits to 12 items or fewer."),
});

export type OutfitFormValues = z.infer<typeof outfitFormSchema>;

export function normalizeOutfitFormValues(values: OutfitFormValues) {
  return {
    ...values,
    occasion: values.occasion || undefined,
    notes: values.notes || undefined,
    itemIds: [...new Set(values.itemIds)],
  };
}
