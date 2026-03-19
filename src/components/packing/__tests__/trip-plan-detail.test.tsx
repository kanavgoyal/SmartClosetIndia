import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TripPlanDetail } from "@/components/packing/trip-plan-detail";

const refresh = vi.fn();
const addManualTripPackingItemAction = vi.fn();
const deleteTripPackingItemAction = vi.fn();
const regenerateTripPackingAction = vi.fn();
const updateTripPackingItemAction = vi.fn();
const updateTripStatusAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/packing/actions", () => ({
  addManualTripPackingItemAction: (...args: unknown[]) => addManualTripPackingItemAction(...args),
  deleteTripPackingItemAction: (...args: unknown[]) => deleteTripPackingItemAction(...args),
  regenerateTripPackingAction: (...args: unknown[]) => regenerateTripPackingAction(...args),
  updateTripPackingItemAction: (...args: unknown[]) => updateTripPackingItemAction(...args),
  updateTripStatusAction: (...args: unknown[]) => updateTripStatusAction(...args),
}));

describe("TripPlanDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    addManualTripPackingItemAction.mockResolvedValue({ success: true, message: "Custom packing item added." });
    deleteTripPackingItemAction.mockResolvedValue({ success: true, message: "Packing item removed." });
    regenerateTripPackingAction.mockResolvedValue({ success: true, message: "Packing list regenerated." });
    updateTripPackingItemAction.mockResolvedValue({ success: true, message: "Packing item updated." });
    updateTripStatusAction.mockResolvedValue({ success: true, message: "Trip status updated." });
  });

  it("supports regenerate, mark packed, and manual item creation", async () => {
    const user = userEvent.setup();

    render(
      <TripPlanDetail
        data={{
          trip: {
            id: "trip-1",
            title: "Goa break",
            destination: "Goa",
            startDate: new Date("2026-04-10"),
            endDate: new Date("2026-04-12"),
            tripType: "LEISURE",
            occasionMix: ["Vacation"],
            status: "READY",
            notes: null,
            weatherSummary: "Goa: 30C / clear",
            createdAt: new Date("2026-04-01"),
            updatedAt: new Date("2026-04-01"),
            itemCount: 1,
            packedCount: 0,
          },
          packingItems: [
            {
              id: "pack-1",
              name: "White tee",
              quantity: 1,
              packed: false,
              recommended: true,
              notes: "Supports core day-to-day trip coverage.",
              clothingItemId: "item-1",
              category: "TOP",
              status: "AVAILABLE",
              imageUrl: null,
            },
          ],
          missingItems: [],
          excludedItems: [],
          reasons: ["Trip length suggests 3 day coverage."],
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /regenerate plan/i }));
    expect(regenerateTripPackingAction).toHaveBeenCalledWith({ tripId: "trip-1" });

    await user.click(screen.getByRole("button", { name: /mark packed/i }));
    expect(updateTripPackingItemAction).toHaveBeenCalledWith(
      expect.objectContaining({
        itemId: "pack-1",
        packed: true,
      }),
    );

    await user.type(screen.getByLabelText(/item name/i), "Passport pouch");
    await user.clear(screen.getByLabelText(/quantity/i));
    await user.type(screen.getByLabelText(/quantity/i), "1");
    await user.click(screen.getByRole("button", { name: /add manual item/i }));
    expect(addManualTripPackingItemAction).toHaveBeenCalledWith(
      expect.objectContaining({
        tripId: "trip-1",
        name: "Passport pouch",
      }),
    );
  });
});
