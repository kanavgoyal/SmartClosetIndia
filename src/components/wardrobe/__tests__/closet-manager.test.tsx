import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClothingImageSource, ClothingItemStatus } from "@prisma/client";
import { ClosetManager } from "@/components/wardrobe/closet-manager";

const replace = vi.fn();
const refresh = vi.fn();
const favoriteAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace,
    refresh,
  }),
  usePathname: () => "/dashboard/closet",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/features/wardrobe/actions", () => ({
  setClothingItemFavoriteAction: (...args: unknown[]) => favoriteAction(...args),
}));

describe("ClosetManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    favoriteAction.mockResolvedValue({ success: true, message: "Wardrobe updated." });
  });

  it("switches into create mode when Add item is selected", async () => {
    const user = userEvent.setup();

    render(
      <ClosetManager
        zones={[{ id: "zone-1", name: "Daily Rail", type: "HANGING" }]}
        items={[
          {
            id: "item-1",
            name: "White Oxford Shirt",
            category: "TOP",
            subcategory: "Oxford shirt",
            brand: "Uniqlo",
            primaryColor: "White",
            sizeLabel: "M",
            fitLabel: "Regular",
            status: ClothingItemStatus.AVAILABLE,
            notes: "Seeded item.",
            purchaseDate: new Date("2026-03-01"),
            purchasePrice: 2499,
            wearCount: 3,
            favorite: false,
            statusUpdatedAt: new Date("2026-03-01"),
            seasonTags: ["All season"],
            occasionTags: ["Office"],
            zoneId: "zone-1",
            zone: { id: "zone-1", name: "Daily Rail", type: "HANGING" },
            images: [
              {
                url: "https://example.com/shirt.jpg",
                storageKey: "uploads/wardrobe/item-1.jpg",
                filename: "item-1.jpg",
                mimeType: "image/jpeg",
                bytes: 1024,
                source: ClothingImageSource.USER_UPLOAD,
                isPrimary: true,
              },
            ],
            attributes: {
              pattern: "Solid",
              material: "Cotton",
              careNotes: "Cold wash",
            },
            createdAt: new Date("2026-03-01"),
            updatedAt: new Date("2026-03-01"),
          },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: /edit clothing item/i })).toBeInTheDocument();
    expect(screen.getByText(/editing metadata for `white oxford shirt`/i)).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /^add item$/i })[0]);

    expect(screen.getByRole("heading", { name: /add clothing item/i })).toBeInTheDocument();
    expect(screen.queryByText(/editing metadata for `white oxford shirt`/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^add item$/i }).length).toBeGreaterThan(0);
  });
});
