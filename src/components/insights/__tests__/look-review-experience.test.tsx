import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { LookReviewExperience } from "@/components/insights/look-review-experience";

const evaluateLookAction = vi.fn();

vi.mock("@/features/outfit-review/actions", () => ({
  evaluateLookAction: (...args: unknown[]) => evaluateLookAction(...args),
}));

describe("LookReviewExperience", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    evaluateLookAction.mockResolvedValue({
      success: true,
      message: "Look review ready.",
      evaluation: {
        styleCoherenceScore: 82,
        colorHarmonyScore: 76,
        occasionSuitabilityScore: 74,
        occasionSuitabilityLabel: "Strong for Office",
        summary: "This combination looks cohesive and should feel well aligned for Office.",
        improvementSuggestions: ["Consider keeping one accent color as the lead."],
        photoNote: "A look photo was attached, but visual analysis is not enabled in this environment yet.",
      },
    });
  });

  it("renders results after evaluating a selected look", async () => {
    const user = userEvent.setup();

    render(
      <LookReviewExperience
        aiImageAnalysisConsent={false}
        savedOutfits={[]}
        wardrobeItems={[
          {
            id: "top",
            name: "Oxford shirt",
            category: ClosetCategory.TOP,
            status: ClothingItemStatus.AVAILABLE,
            brand: "Uniqlo",
            primaryColor: "Blue",
            pattern: "Solid",
            favorite: false,
            occasionTags: ["Office"],
            imageUrl: null,
          },
          {
            id: "bottom",
            name: "Navy trousers",
            category: ClosetCategory.BOTTOM,
            status: ClothingItemStatus.AVAILABLE,
            brand: "Muji",
            primaryColor: "Navy",
            pattern: "Solid",
            favorite: false,
            occasionTags: ["Office"],
            imageUrl: null,
          },
          {
            id: "shoe",
            name: "Brown loafers",
            category: ClosetCategory.FOOTWEAR,
            status: ClothingItemStatus.AVAILABLE,
            brand: "Clarks",
            primaryColor: "Brown",
            pattern: "Solid",
            favorite: false,
            occasionTags: ["Office"],
            imageUrl: null,
          },
        ]}
      />,
    );

    for (const name of ["Oxford shirt", "Navy trousers", "Brown loafers"]) {
      const card = screen.getByText(name).closest("button");
      expect(card).not.toBeNull();
      await user.click(card!);
    }

    await user.click(screen.getByRole("button", { name: /evaluate this look/i }));

    expect(evaluateLookAction).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/strong for office/i)).toBeInTheDocument();
    expect(screen.getByText(/consider keeping one accent color as the lead/i)).toBeInTheDocument();

    const selectedPieces = screen.getByText(/selected pieces/i).parentElement;
    expect(selectedPieces).not.toBeNull();
    expect(within(selectedPieces!).getByText("Oxford shirt")).toBeInTheDocument();
  });

  it("shows consent guidance when image analysis is off", () => {
    render(
      <LookReviewExperience
        aiImageAnalysisConsent={false}
        savedOutfits={[]}
        wardrobeItems={[
          {
            id: "top",
            name: "Oxford shirt",
            category: ClosetCategory.TOP,
            status: ClothingItemStatus.AVAILABLE,
            brand: "Uniqlo",
            primaryColor: "Blue",
            pattern: "Solid",
            favorite: false,
            occasionTags: ["Office"],
            imageUrl: null,
          },
          {
            id: "bottom",
            name: "Navy trousers",
            category: ClosetCategory.BOTTOM,
            status: ClothingItemStatus.AVAILABLE,
            brand: "Muji",
            primaryColor: "Navy",
            pattern: "Solid",
            favorite: false,
            occasionTags: ["Office"],
            imageUrl: null,
          },
        ]}
      />,
    );

    expect(screen.getByText(/photo analysis stays off until you enable ai\/image-analysis consent/i)).toBeInTheDocument();
  });
});
