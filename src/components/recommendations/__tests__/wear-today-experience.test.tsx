import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WearTodayExperience } from "@/components/recommendations/wear-today-experience";

const refresh = vi.fn();
const feedbackAction = vi.fn();
const wearAction = vi.fn();
const saveAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/recommendations/actions", () => ({
  submitRecommendationFeedbackAction: (...args: unknown[]) => feedbackAction(...args),
  wearRecommendedOutfitAction: (...args: unknown[]) => wearAction(...args),
  saveRecommendationAsOutfitAction: (...args: unknown[]) => saveAction(...args),
}));

describe("WearTodayExperience", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    feedbackAction.mockResolvedValue({ success: true, message: "Recommendation liked." });
    wearAction.mockResolvedValue({ success: true, message: "Outfit marked as worn." });
    saveAction.mockResolvedValue({ success: true, message: "Recommendation saved as an outfit." });
  });

  it("renders primary recommendation, reasons, and alternatives", async () => {
    const user = userEvent.setup();

    render(
      <WearTodayExperience
        data={{
          context: {
            occasion: "Office",
            season: "Winter",
            weatherSummary: "17C / cool",
            city: "Bengaluru",
          },
          lowData: false,
          primaryRecommendation: {
            candidateId: "generated-1",
            source: "generated",
            sourceOutfitId: null,
            name: "Today recommendation",
            occasion: "Office",
            itemIds: ["item-1", "item-2", "item-3"],
            reasons: ["Matches the Office occasion directly."],
            confidenceScore: 84,
            score: 78,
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
                category: "TOP",
                status: "AVAILABLE",
                brand: "Uniqlo",
                imageUrl: null,
              },
            ],
          },
          backupRecommendation: {
            candidateId: "generated-2",
            source: "generated",
            sourceOutfitId: null,
            name: "Backup recommendation",
            occasion: "Office",
            itemIds: ["item-4", "item-5", "item-6"],
            reasons: ["Balances familiar pieces without overusing them."],
            confidenceScore: 72,
            score: 65,
            completeness: {
              hasCoreTop: true,
              hasBottom: true,
              hasFootwear: true,
              hasLayer: false,
            },
            items: [
              {
                id: "item-4",
                name: "Backup shirt",
                category: "TOP",
                status: "AVAILABLE",
                brand: null,
                imageUrl: null,
              },
            ],
          },
        }}
      />,
    );

    expect(screen.getByText(/today's best outfit recommendation/i)).toBeInTheDocument();
    expect(screen.getByText(/matches the office occasion directly/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /see alternatives/i }));
    expect(screen.getAllByText(/backup recommendation/i).length).toBeGreaterThan(0);
  });

  it("supports feedback, wore this, save, and low-data empty state", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <WearTodayExperience
        data={{
          context: {
            occasion: "Office",
            season: "Winter",
            weatherSummary: "17C / cool",
            city: null,
          },
          lowData: false,
          primaryRecommendation: {
            candidateId: "generated-1",
            source: "generated",
            sourceOutfitId: null,
            name: "Today recommendation",
            occasion: "Office",
            itemIds: ["item-1", "item-2", "item-3"],
            reasons: ["Matches the Office occasion directly."],
            confidenceScore: 84,
            score: 78,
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
                category: "TOP",
                status: "AVAILABLE",
                brand: "Uniqlo",
                imageUrl: null,
              },
            ],
          },
          backupRecommendation: null,
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^Like$/i }));
    expect(feedbackAction).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /wore this/i }));
    expect(wearAction).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /save as outfit/i }));
    expect(saveAction).toHaveBeenCalledTimes(1);

    rerender(
      <WearTodayExperience
        data={{
          context: {
            occasion: "Everyday",
            season: "Summer",
            weatherSummary: "31C / warm",
            city: null,
          },
          lowData: true,
          primaryRecommendation: null,
          backupRecommendation: null,
        }}
      />,
    );

    expect(screen.getByText(/not enough ready-to-wear data yet/i)).toBeInTheDocument();
  });
});
