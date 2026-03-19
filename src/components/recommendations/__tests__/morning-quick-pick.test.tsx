import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MorningQuickPick } from "@/components/recommendations/morning-quick-pick";

const refresh = vi.fn();
const wearAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/recommendations/actions", () => ({
  wearRecommendedOutfitAction: (...args: unknown[]) => wearAction(...args),
}));

describe("MorningQuickPick", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    wearAction.mockResolvedValue({ success: true, message: "Outfit marked as worn." });
  });

  it("switches occasions instantly and shows availability warnings", async () => {
    const user = userEvent.setup();

    render(
      <MorningQuickPick
        data={{
          context: {
            city: "Bengaluru",
            season: "Summer",
            weatherSummary: "29C / clear",
          },
          defaultOccasion: "Everyday",
          lowData: false,
          variants: [
            {
              occasion: "Everyday",
              unavailableWarnings: ["1 item is currently in laundry and excluded from quick pick."],
              primaryRecommendation: {
                candidateId: "generated-1",
                source: "generated",
                sourceOutfitId: null,
                name: "Everyday recommendation",
                occasion: "Everyday",
                itemIds: ["item-1", "item-2", "item-3"],
                reasons: ["Promotes underused pieces for better wardrobe rotation."],
                confidenceScore: 82,
                score: 74,
                completeness: {
                  hasCoreTop: true,
                  hasBottom: true,
                  hasFootwear: true,
                  hasLayer: false,
                },
                items: [
                  {
                    id: "item-1",
                    name: "White tee",
                    category: "TOP",
                    status: "AVAILABLE",
                    brand: null,
                    imageUrl: null,
                  },
                ],
              },
              backupRecommendation: null,
            },
            {
              occasion: "Office",
              unavailableWarnings: [],
              primaryRecommendation: {
                candidateId: "generated-2",
                source: "generated",
                sourceOutfitId: null,
                name: "Office recommendation",
                occasion: "Office",
                itemIds: ["item-4", "item-5", "item-6"],
                reasons: ["Matches the Office occasion directly."],
                confidenceScore: 88,
                score: 80,
                completeness: {
                  hasCoreTop: true,
                  hasBottom: true,
                  hasFootwear: true,
                  hasLayer: false,
                },
                items: [
                  {
                    id: "item-4",
                    name: "Oxford shirt",
                    category: "TOP",
                    status: "AVAILABLE",
                    brand: "Uniqlo",
                    imageUrl: null,
                  },
                ],
              },
              backupRecommendation: null,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(/availability warnings/i)).toBeInTheDocument();
    expect(screen.getByText(/white tee/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Office$/i }));

    expect(screen.getByText(/office recommendation/i)).toBeInTheDocument();
    expect(screen.queryByText(/availability warnings/i)).not.toBeInTheDocument();
  });

  it("marks the selected quick pick as worn", async () => {
    const user = userEvent.setup();

    render(
      <MorningQuickPick
        data={{
          context: {
            city: null,
            season: "Winter",
            weatherSummary: "18C / overcast",
          },
          defaultOccasion: "Office",
          lowData: false,
          variants: [
            {
              occasion: "Office",
              unavailableWarnings: [],
              primaryRecommendation: {
                candidateId: "generated-2",
                source: "generated",
                sourceOutfitId: null,
                name: "Office recommendation",
                occasion: "Office",
                itemIds: ["item-4", "item-5", "item-6"],
                reasons: ["Matches the Office occasion directly."],
                confidenceScore: 88,
                score: 80,
                completeness: {
                  hasCoreTop: true,
                  hasBottom: true,
                  hasFootwear: true,
                  hasLayer: false,
                },
                items: [
                  {
                    id: "item-4",
                    name: "Oxford shirt",
                    category: "TOP",
                    status: "AVAILABLE",
                    brand: "Uniqlo",
                    imageUrl: null,
                  },
                ],
              },
              backupRecommendation: null,
            },
          ],
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /mark wore this/i }));

    expect(wearAction).toHaveBeenCalledWith({
      recommendation: expect.objectContaining({
        name: "Office recommendation",
      }),
    });
  });

  it("keeps the occasion switch visible when one occasion has no recommendation", async () => {
    const user = userEvent.setup();

    render(
      <MorningQuickPick
        data={{
          context: {
            city: "Bengaluru",
            season: "Monsoon",
            weatherSummary: "24C / rain-aware",
          },
          defaultOccasion: "Travel",
          lowData: false,
          variants: [
            {
              occasion: "Travel",
              unavailableWarnings: ["2 items are currently packed and excluded from quick pick."],
              primaryRecommendation: null,
              backupRecommendation: null,
            },
            {
              occasion: "Everyday",
              unavailableWarnings: [],
              primaryRecommendation: {
                candidateId: "generated-3",
                source: "generated",
                sourceOutfitId: null,
                name: "Everyday recommendation",
                occasion: "Everyday",
                itemIds: ["item-7", "item-8", "item-9"],
                reasons: ["Balances familiar pieces without overusing them."],
                confidenceScore: 79,
                score: 71,
                completeness: {
                  hasCoreTop: true,
                  hasBottom: true,
                  hasFootwear: true,
                  hasLayer: false,
                },
                items: [
                  {
                    id: "item-7",
                    name: "Striped tee",
                    category: "TOP",
                    status: "AVAILABLE",
                    brand: null,
                    imageUrl: null,
                  },
                ],
              },
              backupRecommendation: null,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(/no quick pick for this occasion/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Everyday$/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Everyday$/i }));

    expect(screen.getByText(/everyday recommendation/i)).toBeInTheDocument();
  });
});
