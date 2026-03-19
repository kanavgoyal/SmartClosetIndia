import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { OutfitBuilder } from "@/components/outfits/outfit-builder";

const refresh = vi.fn();
const saveOutfitAction = vi.fn();
const duplicateOutfitAction = vi.fn();
const setOutfitFavoriteAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/outfits/actions", () => ({
  saveOutfitAction: (...args: unknown[]) => saveOutfitAction(...args),
  duplicateOutfitAction: (...args: unknown[]) => duplicateOutfitAction(...args),
  setOutfitFavoriteAction: (...args: unknown[]) => setOutfitFavoriteAction(...args),
}));

describe("OutfitBuilder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saveOutfitAction.mockResolvedValue({ success: true, message: "Outfit saved." });
    duplicateOutfitAction.mockResolvedValue({ success: true, message: "Outfit duplicated." });
    setOutfitFavoriteAction.mockResolvedValue({ success: true, message: "Outfit updated." });
  });

  it("loads an existing outfit into the form for editing", async () => {
    const user = userEvent.setup();

    render(
      <OutfitBuilder
        outfits={[
          {
            id: "outfit-1",
            name: "Friday office",
            occasion: "Office",
            notes: "Add loafers.",
            isFavorite: true,
            wornAt: null,
            createdAt: new Date("2026-03-01"),
            updatedAt: new Date("2026-03-02"),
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
          },
        ]}
        wardrobeItems={[
          {
            id: "item-1",
            name: "Oxford shirt",
            category: ClosetCategory.TOP,
            status: ClothingItemStatus.AVAILABLE,
            brand: "Uniqlo",
            primaryColor: "Blue",
            favorite: false,
            imageUrl: null,
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /edit outfit/i }));

    expect(screen.getByDisplayValue("Friday office")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Add loafers.")).toBeInTheDocument();
    expect(screen.getByText(/outfit preview/i)).toBeInTheDocument();
    expect(screen.getAllByText(/oxford shirt/i).length).toBeGreaterThan(0);
  });

  it("reveals unavailable wardrobe items when editing an outfit that already uses them", async () => {
    const user = userEvent.setup();

    render(
      <OutfitBuilder
        outfits={[
          {
            id: "outfit-2",
            name: "Travel standby",
            occasion: "Travel",
            notes: "",
            isFavorite: false,
            wornAt: null,
            createdAt: new Date("2026-03-01"),
            updatedAt: new Date("2026-03-02"),
            items: [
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
          },
        ]}
        wardrobeItems={[
          {
            id: "item-2",
            name: "Wool coat",
            category: ClosetCategory.OUTERWEAR,
            status: ClothingItemStatus.IN_DRY_CLEAN,
            brand: "COS",
            primaryColor: "Camel",
            favorite: false,
            imageUrl: null,
          },
        ]}
      />,
    );

    expect(screen.queryByText(/wool coat/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /edit outfit/i }));

    expect(screen.getAllByText(/wool coat/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /hide unavailable/i })).toBeInTheDocument();
  });
});
