import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClothingImageSource, ClosetCategory, ClothingItemStatus } from "@prisma/client";
import { ClothingItemDetail } from "@/components/wardrobe/clothing-item-detail";

const push = vi.fn();
const refresh = vi.fn();
const favoriteAction = vi.fn();
const archiveAction = vi.fn();
const deleteAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    refresh,
  }),
}));

vi.mock("@/features/wardrobe/actions", () => ({
  setClothingItemFavoriteAction: (...args: unknown[]) => favoriteAction(...args),
  archiveClothingItemAction: (...args: unknown[]) => archiveAction(...args),
  deleteClothingItemAction: (...args: unknown[]) => deleteAction(...args),
}));

describe("ClothingItemDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    favoriteAction.mockResolvedValue({ success: true, message: "Item added to favorites." });
    archiveAction.mockResolvedValue({ success: true, message: "Item retired from active wardrobe." });
    deleteAction.mockResolvedValue({ success: true, message: "Item deleted from wardrobe." });
  });

  it("renders item metadata and laundry summary", () => {
    render(
      <ClothingItemDetail
        item={{
          id: "item-1",
          name: "Navy Office Shirt",
          category: ClosetCategory.TOP,
          subcategory: "Oxford shirt",
          brand: "Uniqlo",
          primaryColor: "Blue",
          sizeLabel: "M",
          fitLabel: "Regular",
          status: ClothingItemStatus.AVAILABLE,
          notes: "Great for weekday meetings.",
          purchaseDate: new Date("2026-03-01"),
          purchasePrice: 2499,
          wearCount: 6,
          favorite: true,
          statusUpdatedAt: new Date("2026-03-12"),
          seasonTags: ["All season"],
          occasionTags: ["Office"],
          zoneId: "zone-1",
          zone: { id: "zone-1", name: "Work Rail", type: "HANGING" },
          images: [
            {
              url: "https://example.com/shirt.jpg",
              storageKey: "uploads/wardrobe/user-1/shirt.jpg",
              filename: "shirt.jpg",
              mimeType: "image/jpeg",
              bytes: 1200,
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
          updatedAt: new Date("2026-03-12"),
        }}
        zones={[{ id: "zone-1", name: "Work Rail", type: "HANGING" }]}
        laundrySummary={{
          totalBatches: 2,
          activeBatch: {
            id: "batch-1",
            name: "Weekday Wash",
            serviceType: "Laundry",
            vendorName: "Sparkle Press",
            status: "WASHING",
            sentAt: new Date("2026-03-18"),
            expectedReturnAt: new Date("2026-03-20"),
          },
          latestBatch: {
            id: "batch-2",
            name: "Gentle Cycle",
            serviceType: "Laundry",
            vendorName: "Sparkle Press",
            status: "COMPLETED",
            sentAt: new Date("2026-03-10"),
            expectedReturnAt: new Date("2026-03-12"),
            actualReturnAt: new Date("2026-03-11"),
            completedAt: new Date("2026-03-11"),
            cleanedAt: new Date("2026-03-11"),
            returnedAt: new Date("2026-03-11"),
          },
        }}
      />,
    );

    expect(screen.getByText(/navy office shirt/i)).toBeInTheDocument();
    expect(screen.getByText(/great for weekday meetings/i)).toBeInTheDocument();
    expect(screen.getByText(/2 linked/i)).toBeInTheDocument();
    expect(screen.getByText(/Weekday Wash/i)).toBeInTheDocument();
  });

  it("runs favorite, archive, and delete actions through the management UI", async () => {
    const user = userEvent.setup();

    render(
      <ClothingItemDetail
        item={{
          id: "item-1",
          name: "Navy Office Shirt",
          category: ClosetCategory.TOP,
          subcategory: "Oxford shirt",
          brand: "Uniqlo",
          primaryColor: "Blue",
          sizeLabel: "M",
          fitLabel: "Regular",
          status: ClothingItemStatus.AVAILABLE,
          notes: null,
          purchaseDate: null,
          purchasePrice: null,
          wearCount: 6,
          favorite: false,
          statusUpdatedAt: new Date("2026-03-12"),
          seasonTags: ["All season"],
          occasionTags: ["Office"],
          zoneId: "zone-1",
          zone: { id: "zone-1", name: "Work Rail", type: "HANGING" },
          images: [],
          attributes: {
            pattern: "Solid",
            material: "Cotton",
            careNotes: "Cold wash",
          },
          createdAt: new Date("2026-03-01"),
          updatedAt: new Date("2026-03-12"),
        }}
        zones={[{ id: "zone-1", name: "Work Rail", type: "HANGING" }]}
        laundrySummary={null}
      />,
    );

    await user.click(screen.getByRole("button", { name: /favorite/i }));
    expect(favoriteAction).toHaveBeenCalledWith("item-1", true);

    await user.click(screen.getByRole("button", { name: /retire item/i }));
    await user.click(screen.getByRole("button", { name: /confirm retire/i }));
    expect(archiveAction).toHaveBeenCalledWith("item-1");

    await user.click(screen.getByRole("button", { name: /delete item/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(deleteAction).toHaveBeenCalledWith("item-1");
    expect(push).toHaveBeenCalledWith("/dashboard/closet");
  });
});
