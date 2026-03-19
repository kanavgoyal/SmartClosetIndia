import { env } from "@/lib/env";
import type { LookPhotoAnalysisProvider, LookPhotoAnalysisResult } from "@/features/outfit-review/types";

class MockLookPhotoAnalysisProvider implements LookPhotoAnalysisProvider {
  name = "mock";

  async analyzeLookPhoto(): Promise<LookPhotoAnalysisResult> {
    return {
      status: "unsupported",
      notes: ["Photo analysis is not enabled in this environment yet."],
      provider: this.name,
    };
  }
}

export function getLookPhotoAnalysisProvider(): LookPhotoAnalysisProvider {
  switch (env.LOOK_REVIEW_PROVIDER) {
    case "mock":
    default:
      return new MockLookPhotoAnalysisProvider();
  }
}
