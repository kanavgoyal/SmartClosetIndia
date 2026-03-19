import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClosetZoneType, ClothingItemStatus } from "@prisma/client";
import { ZoneManager } from "@/components/closet-zones/zone-manager";

const refresh = vi.fn();
const saveClosetZoneAction = vi.fn();
const deleteClosetZoneAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/closet-zones/actions", () => ({
  saveClosetZoneAction: (...args: unknown[]) => saveClosetZoneAction(...args),
  deleteClosetZoneAction: (...args: unknown[]) => deleteClosetZoneAction(...args),
}));

describe("ZoneManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saveClosetZoneAction.mockResolvedValue({ success: true, message: "Closet zone created." });
    deleteClosetZoneAction.mockResolvedValue({ success: true, message: "Closet zone deleted." });
  });

  it("creates a zone from the management form", async () => {
    const user = userEvent.setup();

    render(<ZoneManager zones={[]} items={[]} />);

    await user.type(screen.getByLabelText(/zone name/i), "Daily Rail");
    await user.click(screen.getByRole("button", { name: /create zone/i }));

    expect(saveClosetZoneAction).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Daily Rail",
      }),
    );
  });

  it("renders organization suggestions and supports delete confirmation", async () => {
    const user = userEvent.setup();

    render(
      <ZoneManager
        zones={[
          {
            id: "zone-1",
            name: "Daily Rail",
            type: ClosetZoneType.HANGING,
            description: null,
          },
        ]}
        items={[
          {
            id: "item-1",
            name: "Oxford Shirt",
            category: "TOP",
            subcategory: null,
            brand: null,
            primaryColor: null,
            sizeLabel: null,
            fitLabel: null,
            status: ClothingItemStatus.AVAILABLE,
            notes: null,
            purchaseDate: null,
            purchasePrice: null,
            wearCount: 1,
            favorite: true,
            statusUpdatedAt: new Date("2026-03-19T00:00:00.000Z"),
            seasonTags: [],
            occasionTags: [],
            zoneId: "zone-1",
            zone: { id: "zone-1", name: "Daily Rail", type: ClosetZoneType.HANGING },
            images: [],
            attributes: null,
            createdAt: new Date("2026-03-19T00:00:00.000Z"),
            updatedAt: new Date("2026-03-19T00:00:00.000Z"),
          },
          {
            id: "item-2",
            name: "Loose Tee",
            category: "TOP",
            subcategory: null,
            brand: null,
            primaryColor: null,
            sizeLabel: null,
            fitLabel: null,
            status: ClothingItemStatus.AVAILABLE,
            notes: null,
            purchaseDate: null,
            purchasePrice: null,
            wearCount: 0,
            favorite: false,
            statusUpdatedAt: new Date("2026-03-19T00:00:00.000Z"),
            seasonTags: [],
            occasionTags: [],
            zoneId: null,
            zone: null,
            images: [],
            attributes: null,
            createdAt: new Date("2026-03-19T00:00:00.000Z"),
            updatedAt: new Date("2026-03-19T00:00:00.000Z"),
          },
        ]}
      />,
    );

    expect(screen.getByText(/assign loose items/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(deleteClosetZoneAction).toHaveBeenCalledWith({ zoneId: "zone-1" });
  });
});
