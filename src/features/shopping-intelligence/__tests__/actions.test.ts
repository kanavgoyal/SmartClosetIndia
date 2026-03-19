import {
  ClosetCategory,
  RecommendationSignal,
  WishlistPriority,
  WishlistStatus,
} from "@prisma/client";
import {
  saveWishlistItemAction,
  submitWishlistFeedbackAction,
} from "@/features/shopping-intelligence/actions";

const requireCurrentUser = vi.fn();
const findFirst = vi.fn();
const create = vi.fn();
const update = vi.fn();
const feedbackCreate = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    wishlistItem: {
      findFirst: (...args: unknown[]) => findFirst(...args),
      create: (...args: unknown[]) => create(...args),
      update: (...args: unknown[]) => update(...args),
    },
    recommendationFeedback: {
      create: (...args: unknown[]) => feedbackCreate(...args),
    },
  },
}));

describe("saveWishlistItemAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
  });

  it("creates a wishlist item with normalized prices", async () => {
    create.mockResolvedValue({ id: "wish-1" });

    const result = await saveWishlistItemAction({
      name: "Lightweight blazer",
      brand: "Mango",
      category: ClosetCategory.OUTERWEAR,
      targetPrice: 7999,
      currentPrice: "",
      productUrl: "",
      notes: "For office layering",
      priority: WishlistPriority.HIGH,
      status: WishlistStatus.ACTIVE,
    });

    expect(result.success).toBe(true);
    expect(create).toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard");
  });

  it("updates an owned wishlist item", async () => {
    findFirst.mockResolvedValue({ id: "wish-1" });
    update.mockResolvedValue({ id: "wish-1" });

    const result = await saveWishlistItemAction({
      id: "wish-1",
      name: "Lightweight blazer",
      brand: "Mango",
      category: ClosetCategory.OUTERWEAR,
      targetPrice: 7499,
      currentPrice: 6999,
      productUrl: "https://example.com/blazer",
      notes: "",
      priority: WishlistPriority.MEDIUM,
      status: WishlistStatus.ACTIVE,
    });

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "wish-1" },
      }),
    );
  });

  it("rejects invalid wishlist payloads", async () => {
    const result = await saveWishlistItemAction({
      name: "x",
      brand: "",
      category: null,
      targetPrice: "",
      currentPrice: "",
      productUrl: "not-a-url",
      notes: "",
      priority: WishlistPriority.MEDIUM,
      status: WishlistStatus.ACTIVE,
    });

    expect(result.success).toBe(false);
    expect(create).not.toHaveBeenCalled();
  });

  it("stores wishlist feedback and marks an item purchased", async () => {
    findFirst.mockResolvedValue({ id: "wish-1" });
    feedbackCreate.mockResolvedValue({ id: "feedback-1" });
    update.mockResolvedValue({ id: "wish-1" });

    const result = await submitWishlistFeedbackAction({
      wishlistItemId: "wish-1",
      signal: RecommendationSignal.BOUGHT,
    });

    expect(result.success).toBe(true);
    expect(feedbackCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          wishlistItemId: "wish-1",
          signal: RecommendationSignal.BOUGHT,
        }),
      }),
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "wish-1" },
        data: { status: WishlistStatus.PURCHASED },
      }),
    );
  });
});
