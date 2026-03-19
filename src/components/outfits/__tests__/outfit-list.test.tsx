import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { OutfitList } from "@/components/outfits/outfit-list";

const refresh = vi.fn();
const favoriteAction = vi.fn();
const duplicateAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/outfits/actions", () => ({
  setOutfitFavoriteAction: (...args: unknown[]) => favoriteAction(...args),
  duplicateOutfitAction: (...args: unknown[]) => duplicateAction(...args),
}));

describe("OutfitList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    favoriteAction.mockResolvedValue({ success: true, message: "Outfit updated." });
    duplicateAction.mockResolvedValue({ success: true, message: "Outfit duplicated." });
  });

  it("filters outfits by search query and favorites", async () => {
    const user = userEvent.setup();

    render(
      <OutfitList
        outfits={[
          {
            id: "outfit-1",
            name: "Friday office",
            occasion: "Office",
            notes: "Sharp and simple",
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
          {
            id: "outfit-2",
            name: "Travel standby",
            occasion: "Travel",
            notes: "Airport layers",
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
                status: ClothingItemStatus.AVAILABLE,
                role: "LAYER",
                brand: "COS",
                imageUrl: null,
              },
            ],
          },
        ]}
      />,
    );

    await user.type(screen.getByPlaceholderText(/search outfits/i), "travel");
    expect(screen.getByText(/travel standby/i)).toBeInTheDocument();
    expect(screen.queryByText(/friday office/i)).not.toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText(/search outfits/i));
    await user.click(screen.getByRole("button", { name: /favorites only/i }));

    expect(screen.getByText(/friday office/i)).toBeInTheDocument();
    expect(screen.queryByText(/travel standby/i)).not.toBeInTheDocument();
  });
});
