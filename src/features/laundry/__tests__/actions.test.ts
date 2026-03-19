import { ClothingItemStatus, LaundryBatchStatus, LaundryServiceType } from "@prisma/client";
import {
  createLaundryBatchAction,
  markLaundryBatchReturnedAction,
  updateLaundryBatchStatusAction,
} from "@/features/laundry/actions";
import * as serviceModule from "@/features/laundry/service";
import { requireCurrentUser } from "@/lib/auth/session";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: vi.fn(),
}));

describe("laundry actions", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(requireCurrentUser).mockResolvedValue({
      id: "user-1",
      email: "demo@smartcloset.ai",
      name: "Demo",
      role: "USER",
      onboardingCompleted: true,
    } as never);
  });

  it("creates a laundry batch through the lifecycle service", async () => {
    const createSpy = vi.spyOn(serviceModule, "createLaundryBatch").mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.SENT,
      serviceType: LaundryServiceType.LAUNDRY,
    } as never);

    const result = await createLaundryBatchAction({
      name: "Friday wash",
      serviceType: LaundryServiceType.LAUNDRY,
      vendorName: "Quick Clean",
      sentAt: "2026-03-19",
      expectedReturnAt: "2026-03-21",
      notes: "",
      itemIds: ["item-1"],
    });

    expect(result.success).toBe(true);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        serviceType: LaundryServiceType.LAUNDRY,
        itemIds: ["item-1"],
      }),
    );
  });

  it("returns validation errors for an invalid create payload", async () => {
    const result = await createLaundryBatchAction({
      name: "",
      serviceType: LaundryServiceType.LAUNDRY,
      vendorName: "",
      sentAt: "2026-03-19",
      expectedReturnAt: "2026-03-18",
      notes: "",
      itemIds: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors?.itemIds?.[0]).toMatch(/at least one/i);
    }
  });

  it("marks a batch returned through the lifecycle service", async () => {
    const completeSpy = vi.spyOn(serviceModule, "completeLaundryBatch").mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.RETURNED,
      actualReturnAt: new Date("2026-03-21T00:00:00.000Z"),
    } as never);

    const result = await markLaundryBatchReturnedAction({
      batchId: "batch-1",
      actualReturnAt: "2026-03-21",
      returnItemStatus: ClothingItemStatus.AVAILABLE,
      notes: "Ready back in closet",
    });

    expect(result.success).toBe(true);
    expect(completeSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        batchId: "batch-1",
        returnItemStatus: ClothingItemStatus.AVAILABLE,
      }),
    );
  });

  it("updates batch status through the lifecycle service", async () => {
    const updateSpy = vi.spyOn(serviceModule, "updateLaundryBatchStatus").mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.IN_SERVICE,
      expectedReturnAt: new Date("2026-03-22T00:00:00.000Z"),
    } as never);

    const result = await updateLaundryBatchStatusAction({
      batchId: "batch-1",
      status: LaundryBatchStatus.IN_SERVICE,
      expectedReturnAt: "2026-03-22",
      notes: "",
    });

    expect(result.success).toBe(true);
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        batchId: "batch-1",
        status: LaundryBatchStatus.IN_SERVICE,
      }),
    );
  });
});
