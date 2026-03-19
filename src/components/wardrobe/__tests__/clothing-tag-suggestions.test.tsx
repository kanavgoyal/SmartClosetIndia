import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClosetCategory } from "@prisma/client";
import { ClothingTagSuggestions } from "@/components/wardrobe/clothing-tag-suggestions";

describe("ClothingTagSuggestions", () => {
  it("renders suggestions and applies them when confirmed", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onDismiss = vi.fn();

    render(
      <ClothingTagSuggestions
        suggestion={{
          category: ClosetCategory.TOP,
          color: "Blue",
          pattern: "Striped",
          season: "All season",
          occasion: "Office",
          summary: "Heuristic suggestion based on image metadata.",
          provider: "mock",
          confidence: "medium",
        }}
        onApply={onApply}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText(/suggested tags/i)).toBeInTheDocument();
    expect(screen.getByText("Blue")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /apply suggestions/i }));
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        category: ClosetCategory.TOP,
        occasion: "Office",
      }),
    );
  });

  it("allows dismissing the suggestion card", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onDismiss = vi.fn();

    render(
      <ClothingTagSuggestions
        suggestion={{
          color: "Blue",
          summary: "Fallback suggestion.",
          provider: "mock",
          confidence: "low",
        }}
        onApply={onApply}
        onDismiss={onDismiss}
      />,
    );

    await user.click(screen.getByRole("button", { name: /dismiss/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });
});
