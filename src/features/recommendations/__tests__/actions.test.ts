import { ClosetCategory, RecommendationSignal, RecommendationTargetType } from "@prisma/client";
import {
  saveRecommendationAsOutfitAction,
  submitRecommendationFeedbackAction,
  wearRecommendedOutfitAction,
} from "@/features/recommendations/actions";
import type { RecommendationDisplay } from "@/features/recommendations/types";

const requireCurrentUser = vi.fn();
const feedbackCreate = vi.fn();
const outfitCreate = vi.fn();
const outfitFindFirst = vi.fn();
const outfitUpdate = vi.fn();
const clothingItemFindMany = vi.fn();
const clothingItemUpdate = vi.fn();
const transaction = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    recommendationFeedback: {
      create: (...args: unknown[]) => feedbackCreate(...args),
    },
    outfit: {
      create: (...args: unknown[]) => outfitCreate(...args),
      findFirst: (...args: unknown[]) => outfitFindFirst(...args),
      update: (...args: unknown[]) => outfitUpdate(...args),
    },
    clothingItem: {
      findMany: (...args: unknown[]) => clothingItemFindMany(...args),
      update: (...args: unknown[]) => clothingItemUpdate(...args),
    },
    $transaction: (...args: unknown[]) => transaction(...args),
  },
}));

function buildRecommendation(overrides: Partial<RecommendationDisplay> = {}): RecommendationDisplay {
  return {
    candidateId: "generated:item-1-item-2-item-3",
    source: "generated",
    sourceOutfitId: null,
    name: "Today recommendation",
    occasion: "Office",
    itemIds: ["item-1", "item-2", "item-3"],
    reasons: ["Matches the Office occasion directly."],
    confidenceScore: 82,
    score: 75,
    completeness: {
      hasCoreTop: true,
      hasBottom: true,
      hasFootwear: true,
      hasLayer: false,
    },
    items: [
      {
        id: "item-1",
        name: "Oxford shirt",
        category: ClosetCategory.TOP,
        status: "AVAILABLE",
        brand: "Uniqlo",
        imageUrl: null,
      },
      {
        id: "item-2",
        name: "Trouser",
        category: ClosetCategory.BOTTOM,
        status: "AVAILABLE",
        brand: null,
        imageUrl: null,
      },
      {
        id: "item-3",
        name: "Loafer",
        category: ClosetCategory.FOOTWEAR,
        status: "AVAILABLE",
        brand: null,
        imageUrl: null,
      },
    ],
    ...overrides,
  };
}

describe("recommendation actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    transaction.mockImplementation(async (operations: unknown[]) => Promise.all(operations as Promise<unknown>[]));
  });

  it("persists like/dislike feedback", async () => {
    feedbackCreate.mockResolvedValue({ id: "feedback-1" });

    const result = await submitRecommendationFeedbackAction({
      recommendation: buildRecommendation({ sourceOutfitId: "outfit-1", candidateId: "outfit-1", source: "saved_outfit" }),
      signal: "like",
    });

    expect(result.success).toBe(true);
    expect(feedbackCreate).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        targetType: RecommendationTargetType.OUTFIT,
        signal: RecommendationSignal.LIKE,
        outfitId: "outfit-1",
        score: 82,
        reason: "Matches the Office occasion directly.",
      },
    });
  });

  it("saves a generated recommendation as an outfit and logs feedback", async () => {
    clothingItemFindMany.mockResolvedValue([
      { id: "item-1", category: ClosetCategory.TOP },
      { id: "item-2", category: ClosetCategory.BOTTOM },
      { id: "item-3", category: ClosetCategory.FOOTWEAR },
    ]);
    outfitCreate.mockResolvedValue({ id: "outfit-1" });
    feedbackCreate.mockResolvedValue({ id: "feedback-1" });

    const result = await saveRecommendationAsOutfitAction({
      recommendation: buildRecommendation(),
    });

    expect(result.success).toBe(true);
    expect(outfitCreate).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        name: "Today recommendation",
        occasion: "Office",
        notes: "Matches the Office occasion directly.",
        items: {
          create: [
            { clothingItemId: "item-1", role: "CORE", sortOrder: 0 },
            { clothingItemId: "item-2", role: "CORE", sortOrder: 1 },
            { clothingItemId: "item-3", role: "FOOTWEAR", sortOrder: 2 },
          ],
        },
      },
    });
  });

  it("marks a saved outfit recommendation as worn", async () => {
    outfitFindFirst.mockResolvedValue({
      id: "outfit-1",
      items: [{ clothingItemId: "item-1" }, { clothingItemId: "item-2" }],
    });
    outfitUpdate.mockResolvedValue({ id: "outfit-1" });
    clothingItemUpdate.mockResolvedValue({});

    const result = await wearRecommendedOutfitAction({
      recommendation: buildRecommendation({
        candidateId: "outfit-1",
        source: "saved_outfit",
        sourceOutfitId: "outfit-1",
      }),
    });

    expect(result.success).toBe(true);
    expect(outfitUpdate).toHaveBeenCalledWith({
      where: { id: "outfit-1" },
      data: { wornAt: expect.any(Date) },
    });
    expect(clothingItemUpdate).toHaveBeenCalledWith({
      where: { id: "item-1" },
      data: {
        wearCount: { increment: 1 },
        lastWornAt: expect.any(Date),
      },
    });
  });
});

