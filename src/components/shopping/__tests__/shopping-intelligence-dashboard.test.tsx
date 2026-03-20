import { ClosetCategory, RecommendationSignal, WishlistPriority, WishlistStatus } from "@prisma/client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ShoppingIntelligenceDashboard } from "@/components/shopping/shopping-intelligence-dashboard";

const refresh = vi.fn();
const saveWishlistItemAction = vi.fn();
const submitWishlistFeedbackAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/shopping-intelligence/actions", () => ({
  saveWishlistItemAction: (...args: unknown[]) => saveWishlistItemAction(...args),
  submitWishlistFeedbackAction: (...args: unknown[]) => submitWishlistFeedbackAction(...args),
}));

describe("ShoppingIntelligenceDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saveWishlistItemAction.mockResolvedValue({ success: true, message: "Wishlist item added." });
    submitWishlistFeedbackAction.mockResolvedValue({
      success: true,
      message: "Wishlist feedback saved.",
    });
  });

  it("renders insights, seeds the wishlist form from a purpose recommendation, and saves", async () => {
    const user = userEvent.setup();

    render(
      <ShoppingIntelligenceDashboard
        data={{
          wardrobeItemCount: 7,
          intelligence: {
            gaps: [
              {
                category: ClosetCategory.OUTERWEAR,
                severity: "medium",
                title: "A layer would increase versatility",
                reason: "A light layer would increase reuse.",
              },
            ],
            duplicateWarnings: [
              {
                wishlistItemId: "wish-1",
                candidateName: "Relaxed blazer",
                duplicateWarning: {
                  level: "medium",
                  reason: "This overlaps with an item already in the wardrobe.",
                  conflictingItemIds: ["item-3"],
                },
                compatibility: {
                  score: 78,
                  createsCombinations: 9,
                  reasons: ["Creates about 9 new combinations with available wardrobe pieces."],
                },
              },
            ],
            buyWithPurposeRecommendations: [
              {
                category: ClosetCategory.OUTERWEAR,
                title: "Buy a outerwear with purpose",
                reason: "A light layer would increase reuse.",
                estimatedCombinations: 12,
              },
            ],
          },
          wishlistItems: [
            {
              id: "wish-1",
              name: "Relaxed blazer",
              brand: "Mango",
              category: ClosetCategory.OUTERWEAR,
              targetPrice: 7999,
              currentPrice: null,
              productUrl: null,
              notes: "For office layering",
              priority: WishlistPriority.HIGH,
              status: WishlistStatus.ACTIVE,
              latestFeedbackSignal: null,
              createdAt: new Date("2026-03-01T00:00:00.000Z"),
              updatedAt: new Date("2026-03-01T00:00:00.000Z"),
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(/buy with purpose, not guesswork/i)).toBeInTheDocument();
    expect(screen.getByText(/duplicate warnings and compatibility/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add to wishlist draft/i }));
    expect(screen.getByDisplayValue(/new outerwear piece/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/name/i));
    await user.type(screen.getByLabelText(/name/i), "Travel blazer");
    await user.click(screen.getByRole("button", { name: /^add to wishlist$/i }));

    expect(saveWishlistItemAction).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Travel blazer",
        category: ClosetCategory.OUTERWEAR,
      }),
    );
  });

  it("supports wishlist feedback actions and low-data empty state", async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <ShoppingIntelligenceDashboard
        data={{
          wardrobeItemCount: 4,
          intelligence: {
            gaps: [],
            duplicateWarnings: [
              {
                wishlistItemId: "wish-1",
                candidateName: "Relaxed blazer",
                duplicateWarning: null,
                compatibility: {
                  score: 82,
                  createsCombinations: 8,
                  reasons: ["Creates about 8 new combinations with available wardrobe pieces."],
                },
              },
            ],
            buyWithPurposeRecommendations: [],
          },
          wishlistItems: [
            {
              id: "wish-1",
              name: "Relaxed blazer",
              brand: null,
              category: ClosetCategory.OUTERWEAR,
              targetPrice: null,
              currentPrice: 6499,
              productUrl: null,
              notes: null,
              priority: WishlistPriority.MEDIUM,
              status: WishlistStatus.ACTIVE,
              latestFeedbackSignal: RecommendationSignal.LIKE,
              createdAt: new Date("2026-03-01T00:00:00.000Z"),
              updatedAt: new Date("2026-03-01T00:00:00.000Z"),
            },
          ],
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /bought/i }));
    expect(submitWishlistFeedbackAction).toHaveBeenCalledWith({
      wishlistItemId: "wish-1",
      signal: RecommendationSignal.BOUGHT,
    });

    unmount();

    render(
      <ShoppingIntelligenceDashboard
        data={{
          wardrobeItemCount: 0,
          intelligence: {
            gaps: [],
            duplicateWarnings: [],
            buyWithPurposeRecommendations: [],
          },
          wishlistItems: [],
        }}
      />,
    );

    expect(screen.getByText(/shopping guidance needs wardrobe context/i)).toBeInTheDocument();
  });
});
