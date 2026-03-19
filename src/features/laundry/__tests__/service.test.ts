import {
  ClothingItemStatus,
  LaundryBatchStatus,
  LaundryServiceType,
} from "@prisma/client";
import {
  cancelLaundryBatch,
  completeLaundryBatch,
  createLaundryBatch,
  getClothingItemStatusForLaundryService,
  getLaundryServiceTypeLabel,
  isLaundryBatchOpen,
  updateLaundryBatchStatus,
} from "@/features/laundry/service";

function createDbMock() {
  return {
    $transaction: vi.fn(),
    clothingItem: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
    laundryBatch: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    laundryBatchItem: {
      update: vi.fn(),
    },
  };
}

type DbMock = ReturnType<typeof createDbMock>;

let dbMock: DbMock = createDbMock();

describe("laundry batch lifecycle service", () => {
  beforeEach(() => {
    dbMock = createDbMock();
    dbMock.$transaction.mockImplementation(async (callback: (tx: DbMock) => Promise<unknown>) => callback(dbMock));
    vi.clearAllMocks();
  });

  it("maps service types to item statuses and labels", () => {
    expect(getLaundryServiceTypeLabel(LaundryServiceType.DRY_CLEAN)).toBe("Dry clean");
    expect(getClothingItemStatusForLaundryService(LaundryServiceType.IRONING)).toBe(
      ClothingItemStatus.IN_IRONING,
    );
    expect(isLaundryBatchOpen(LaundryBatchStatus.SENT)).toBe(true);
    expect(isLaundryBatchOpen(LaundryBatchStatus.RETURNED)).toBe(false);
  });

  it("creates a batch and moves items into the service status", async () => {
    dbMock.clothingItem.findMany.mockResolvedValue([
      { id: "item-1", status: ClothingItemStatus.AVAILABLE },
      { id: "item-2", status: ClothingItemStatus.AVAILABLE },
    ]);
    dbMock.laundryBatch.create.mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.SENT,
      serviceType: LaundryServiceType.DRY_CLEAN,
    });

    const result = await createLaundryBatch(
      {
        userId: "user-1",
        itemIds: ["item-1", "item-2"],
        serviceType: LaundryServiceType.DRY_CLEAN,
        vendorName: "Sparkle Press",
      },
      dbMock,
    );

    expect(result).toEqual({
      id: "batch-1",
      status: LaundryBatchStatus.SENT,
      serviceType: LaundryServiceType.DRY_CLEAN,
    });
    expect(dbMock.laundryBatch.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: LaundryBatchStatus.SENT,
          serviceType: LaundryServiceType.DRY_CLEAN,
          vendorName: "Sparkle Press",
        }),
      }),
    );
    expect(dbMock.clothingItem.update).toHaveBeenCalledTimes(2);
    expect(dbMock.clothingItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "item-1" },
        data: expect.objectContaining({
          status: ClothingItemStatus.IN_DRY_CLEAN,
          statusUpdatedAt: expect.any(Date),
        }),
      }),
    );
  });

  it("progresses an open batch without changing item statuses", async () => {
    dbMock.laundryBatch.findFirst.mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.SENT,
      sentAt: new Date("2026-03-19T00:00:00.000Z"),
    });
    dbMock.laundryBatch.update.mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.IN_SERVICE,
      expectedReturnAt: new Date("2026-03-21T00:00:00.000Z"),
    });

    const result = await updateLaundryBatchStatus(
      {
        userId: "user-1",
        batchId: "batch-1",
        status: LaundryBatchStatus.IN_SERVICE,
        expectedReturnAt: new Date("2026-03-21T00:00:00.000Z"),
      },
      dbMock,
    );

    expect(result.status).toBe(LaundryBatchStatus.IN_SERVICE);
    expect(dbMock.clothingItem.update).not.toHaveBeenCalled();
  });

  it("returns a batch and restores item availability", async () => {
    dbMock.laundryBatch.findFirst.mockResolvedValue({
      id: "batch-1",
      serviceType: LaundryServiceType.LAUNDRY,
      status: LaundryBatchStatus.READY_FOR_RETURN,
      items: [
        {
          id: "batch-item-1",
          clothingItemId: "item-1",
          statusBeforeService: ClothingItemStatus.AVAILABLE,
          clothingItem: {
            status: ClothingItemStatus.IN_LAUNDRY,
          },
        },
      ],
    });
    dbMock.laundryBatch.update.mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.RETURNED,
      actualReturnAt: new Date("2026-03-22T00:00:00.000Z"),
    });

    const result = await completeLaundryBatch(
      {
        userId: "user-1",
        batchId: "batch-1",
      },
      dbMock,
    );

    expect(result.status).toBe(LaundryBatchStatus.RETURNED);
    expect(dbMock.laundryBatchItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "batch-item-1" },
        data: expect.objectContaining({
          statusAfterReturn: ClothingItemStatus.AVAILABLE,
          returnedAt: expect.any(Date),
        }),
      }),
    );
    expect(dbMock.clothingItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "item-1" },
        data: expect.objectContaining({
          status: ClothingItemStatus.AVAILABLE,
        }),
      }),
    );
  });

  it("cancels an open batch and restores prior item statuses", async () => {
    dbMock.laundryBatch.findFirst.mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.SENT,
      items: [
        {
          id: "batch-item-1",
          clothingItemId: "item-1",
          statusBeforeService: ClothingItemStatus.AVAILABLE,
          clothingItem: {
            status: ClothingItemStatus.IN_LAUNDRY,
          },
        },
      ],
    });
    dbMock.laundryBatch.update.mockResolvedValue({
      id: "batch-1",
      status: LaundryBatchStatus.CANCELLED,
    });

    const result = await cancelLaundryBatch(
      {
        userId: "user-1",
        batchId: "batch-1",
      },
      dbMock,
    );

    expect(result.status).toBe(LaundryBatchStatus.CANCELLED);
    expect(dbMock.clothingItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "item-1" },
        data: expect.objectContaining({
          status: ClothingItemStatus.AVAILABLE,
        }),
      }),
    );
  });
});
