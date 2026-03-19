import { z } from "zod";
import { ClosetCategory } from "@prisma/client";
import { occasionOptions, seasonOptions } from "@/features/wardrobe/constants";
import { uploadedWardrobeImageSchema } from "@/features/wardrobe/upload";

export const clothingTagSuggestionSchema = z.object({
  category: z.nativeEnum(ClosetCategory).optional(),
  color: z.string().min(1).max(40).optional(),
  pattern: z.string().min(1).max(40).optional(),
  season: z.enum(seasonOptions).optional(),
  occasion: z.enum(occasionOptions).optional(),
  summary: z.string().min(1).max(240),
  provider: z.string().min(1),
  confidence: z.enum(["low", "medium"]),
});

export const clothingTaggingRequestSchema = z.object({
  image: uploadedWardrobeImageSchema,
});

export type ClothingTagSuggestion = z.infer<typeof clothingTagSuggestionSchema>;
export type ClothingTaggingRequest = z.infer<typeof clothingTaggingRequestSchema>;

export interface ClothingTaggingService {
  suggestTags(input: ClothingTaggingRequest): Promise<ClothingTagSuggestion>;
}
