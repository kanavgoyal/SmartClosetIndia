import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { OutfitDetail } from "@/components/outfits/outfit-detail";

const push = vi.fn();
const refresh = vi.fn();
const favoriteAction = vi.fn();
const markWornAction = vi.fn();
const deleteOutfitAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    refresh,
  }),
}));

vi.mock("@/features/outfits/actions", () => ({
  setOutfitFavoriteAction: (...args: unknown[]) => favoriteAction(...args),
  markOutfitWornAction: (...args: unknown[]) => markWornAction(...args),
  deleteOutfitAction: (...args: unknown[]) => deleteOutfitAction(...args),
}));

describe("OutfitDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    favoriteAction.mockResolvedValue({ success: true, message: "Outfit added to favorites." });
    markWornAction.mockResolvedValue({ success: true, message: "Outfit marked as worn." });
    deleteOutfitAction.mockResolvedValue({ success: true, message: "Outfit deleted." });
  });

  it("renders outfit items and availability badges", () => {
    render(
      <OutfitDetail
        outfit={{
          id: "outfit-1",
          name: "Travel standby",
          occasion: "Travel",
          notes: "Easy airport layers",
          isFavorite: false,
          wornAt: new Date("2026-03-10"),
          createdAt: new Date("2026-03-01"),
          updatedAt: new Date("2026-03-12"),
          items: [
            {
              id: "outfit-item-1",
              clothingItemId: "item-1",
              name: "Oxford shirt",
              category: ClosetCategory.TOP,
              status: ClothingItemStatus.AVAILABLE,
              role: "CORE",
              brand: "Uniqlo",
              imageUrl: null,
            },
            {
              id: "outfit-item-2",
              clothingItemId: "item-2",
              name: "Wool coat",
              category: ClosetCategory.OUTERWEAR,
              status: ClothingItemStatus.IN_DRY_CLEAN,
              role: "LAYER",
              brand: "COS",
              imageUrl: null,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(/travel standby/i)).toBeInTheDocument();
    expect(screen.getByText(/1 unavailable/i)).toBeInTheDocument();
    expect(screen.getAllByText(/wool coat/i).length).toBeGreaterThan(0);
  });

  it("supports favorite, mark worn, and delete flows", async () => {
    const user = userEvent.setup();

    render(
      <OutfitDetail
        outfit={{
          id: "outfit-1",
          name: "Travel standby",
          occasion: "Travel",
          notes: "",
          isFavorite: false,
          wornAt: null,
          createdAt: new Date("2026-03-01"),
          updatedAt: new Date("2026-03-12"),
          items: [
            {
              id: "outfit-item-1",
              clothingItemId: "item-1",
              name: "Oxford shirt",
              category: ClosetCategory.TOP,
              status: ClothingItemStatus.AVAILABLE,
              role: "CORE",
              brand: "Uniqlo",
              imageUrl: null,
            },
          ],
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /favorite/i }));
    expect(favoriteAction).toHaveBeenCalledWith("outfit-1", true);

    await user.click(screen.getByRole("button", { name: /mark wore this/i }));
    expect(markWornAction).toHaveBeenCalledWith("outfit-1");

    await user.click(screen.getByRole("button", { name: /delete outfit/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(deleteOutfitAction).toHaveBeenCalledWith("outfit-1");
    expect(push).toHaveBeenCalledWith("/dashboard/outfits");
  });
});
