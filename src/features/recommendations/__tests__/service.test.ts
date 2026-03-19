import { buildRecommendationContext } from "@/features/recommendations/service";

describe("buildRecommendationContext", () => {
  it("deduplicates and organizes recommendation signals", () => {
    const result = buildRecommendationContext({
      stylePreferences: ["Minimal", "Minimal", "Classic"],
      commonUseCases: ["Travel", "Office days", "Travel"],
      wardrobeGoals: ["Pack faster", "Pack faster"],
      fitPreferences: ["Regular fit", "Tailored"],
      recentFeedbackReasons: ["Too formal", "Too formal", "Wrong fit"],
    });

    expect(result.anchors).toEqual(["Minimal", "Classic", "Regular fit", "Tailored"]);
    expect(result.useCases).toEqual(["Travel", "Office days"]);
    expect(result.goals).toEqual(["Pack faster"]);
    expect(result.frictionPoints).toEqual(["Too formal", "Wrong fit"]);
  });
});
