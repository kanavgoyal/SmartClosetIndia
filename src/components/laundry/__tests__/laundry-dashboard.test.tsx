import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClothingItemStatus, LaundryBatchStatus, LaundryServiceType } from "@prisma/client";
import { LaundryDashboard } from "@/components/laundry/laundry-dashboard";

const refresh = vi.fn();
const createLaundryBatchAction = vi.fn();
const markLaundryBatchReturnedAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/laundry/actions", () => ({
  createLaundryBatchAction: (...args: unknown[]) => createLaundryBatchAction(...args),
  markLaundryBatchReturnedAction: (...args: unknown[]) => markLaundryBatchReturnedAction(...args),
}));

describe("LaundryDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createLaundryBatchAction.mockResolvedValue({ success: true, message: "Laundry batch created." });
    markLaundryBatchReturnedAction.mockResolvedValue({
      success: true,
      message: "Laundry batch marked as returned.",
    });
  });

  it("submits a create batch flow", async () => {
    const user = userEvent.setup();

    render(
      <LaundryDashboard
        batches={[]}
        selectableItems={[
          {
            id: "item-1",
            name: "White tee",
            category: "TOP",
            brand: "Uniqlo",
            primaryColor: "White",
            status: ClothingItemStatus.AVAILABLE,
            imageUrl: null,
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /white tee/i }));
    await user.click(screen.getByRole("button", { name: /create batch/i }));

    expect(createLaundryBatchAction).toHaveBeenCalledTimes(1);
    expect(createLaundryBatchAction).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceType: LaundryServiceType.LAUNDRY,
        itemIds: ["item-1"],
      }),
    );
  });

  it("marks an active batch returned", async () => {
    const user = userEvent.setup();

    render(
      <LaundryDashboard
        selectableItems={[]}
        batches={[
          {
            id: "batch-1",
            name: "Friday wash",
            serviceType: LaundryServiceType.LAUNDRY,
            serviceTypeLabel: "Laundry",
            vendorName: "Quick Clean",
            status: LaundryBatchStatus.SENT,
            sentAt: new Date("2026-03-19T00:00:00.000Z"),
            expectedReturnAt: new Date("2026-03-21T00:00:00.000Z"),
            actualReturnAt: null,
            notes: null,
            itemCount: 2,
            delayed: false,
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /mark returned/i }));

    expect(markLaundryBatchReturnedAction).toHaveBeenCalledTimes(1);
    expect(markLaundryBatchReturnedAction).toHaveBeenCalledWith(
      expect.objectContaining({
        batchId: "batch-1",
        returnItemStatus: ClothingItemStatus.AVAILABLE,
      }),
    );
  });
});
