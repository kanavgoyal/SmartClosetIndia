import { env } from "@/lib/env";
import { DeterministicMockClothingTagger } from "@/features/wardrobe/mock-tagger";
import type { ClothingTaggingService } from "@/features/wardrobe/tagging";

let provider: ClothingTaggingService | null = null;

export function getClothingTaggingService(): ClothingTaggingService {
  if (provider) {
    return provider;
  }

  switch (env.CLOTHING_TAGGER_PROVIDER) {
    case "mock":
      provider = new DeterministicMockClothingTagger();
      return provider;
    default:
      throw new Error(`Unsupported clothing tagger provider: ${env.CLOTHING_TAGGER_PROVIDER}`);
  }
}
