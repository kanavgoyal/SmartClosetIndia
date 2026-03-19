import { ClosetCategory } from "@prisma/client";
import {
  deleteOutfitAction,
  duplicateOutfitAction,
  markOutfitWornAction,
  saveOutfitAction,
  setOutfitFavoriteAction,
} from "@/features/outfits/actions";

const requireCurrentUser = vi.fn();
const revalidatePath = vi.fn();
const clothingItemFindMany = vi.fn();
const outfitFindFirst = vi.fn();
const outfitCreate = vi.fn();
const outfitUpdate = vi.fn();
const outfitDelete = vi.fn();
const clothingItemUpdate = vi.fn();
const transaction = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    clothingItem: {
      findMany: (...args: unknown[]) => clothingItemFindMany(...args),
      update: (...args: unknown[]) => clothingItemUpdate(...args),
    },
    outfit: {
      findFirst: (...args: unknown[]) => outfitFindFirst(...args),
      create: (...args: unknown[]) => outfitCreate(...args),
      update: (...args: unknown[]) => outfitUpdate(...args),
      delete: (...args: unknown[]) => outfitDelete(...args),
    },
    $transaction: (...args: unknown[]) => transaction(...args),
  },
}));

describe("outfit actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    transaction.mockImplementation(async (operations: unknown[]) => Promise.all(operations as Promise<unknown>[]));
  });

  it("creates an outfit from selected wardrobe items", async () => {
    clothingItemFindMany.mockResolvedValue([
      { id: "item-1", category: ClosetCategory.TOP },
      { id: "item-2", category: ClosetCategory.FOOTWEAR },
    ]);
    outfitCreate.mockResolvedValue({ id: "outfit-1" });

    const result = await saveOutfitAction({
      name: "Airport layers",
      occasion: "Travel",
      notes: "Comfortable and polished.",
      itemIds: ["item-1", "item-2"],
    });

    expect(result.success).toBe(true);
    expect(outfitCreate).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        name: "Airport layers",
        occasion: "Travel",
        notes: "Comfortable and polished.",
        items: {
          create: [
            { clothingItemId: "item-1", role: "CORE", sortOrder: 0 },
            { clothingItemId: "item-2", role: "FOOTWEAR", sortOrder: 1 },
          ],
        },
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/outfits");
  });

  it("updates an owned outfit and replaces its items", async () => {
    clothingItemFindMany.mockResolvedValue([
      { id: "item-3", category: ClosetCategory.OUTERWEAR },
      { id: "item-4", category: ClosetCategory.ACCESSORY },
    ]);
    outfitFindFirst.mockResolvedValue({ id: "outfit-1" });
    outfitUpdate.mockResolvedValue({ id: "outfit-1" });

    const result = await saveOutfitAction({
      id: "outfit-1",
      name: "Event layers",
      occasion: "Event",
      notes: "",
      itemIds: ["item-3", "item-4"],
    });

    expect(result.success).toBe(true);
    expect(outfitFindFirst).toHaveBeenCalledWith({
      where: { id: "outfit-1", userId: "user-1" },
      select: { id: true },
    });
    expect(outfitUpdate).toHaveBeenCalledWith({
      where: { id: "outfit-1" },
      data: {
        name: "Event layers",
        occasion: "Event",
        notes: undefined,
        items: {
          deleteMany: {},
          create: [
            { clothingItemId: "item-3", role: "LAYER", sortOrder: 0 },
            { clothingItemId: "item-4", role: "ACCESSORY", sortOrder: 1 },
          ],
        },
      },
    });
  });

  it("duplicates an owned outfit", async () => {
    outfitFindFirst.mockResolvedValue({
      id: "outfit-1",
      name: "Friday office",
      occasion: "Office",
      notes: "Easy polish",
      items: [
        { clothingItemId: "item-1", role: "CORE", sortOrder: 0 },
        { clothingItemId: "item-2", role: "FOOTWEAR", sortOrder: 1 },
      ],
    });
    outfitCreate.mockResolvedValue({ id: "outfit-2" });

    const result = await duplicateOutfitAction("outfit-1");

    expect(result.success).toBe(true);
    expect(outfitCreate).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        name: "Friday office Copy",
        occasion: "Office",
        notes: "Easy polish",
        isFavorite: false,
        items: {
          create: [
            { clothingItemId: "item-1", role: "CORE", sortOrder: 0 },
            { clothingItemId: "item-2", role: "FOOTWEAR", sortOrder: 1 },
          ],
        },
      },
    });
  });

  it("updates favorite state for an owned outfit", async () => {
    outfitFindFirst.mockResolvedValue({ id: "outfit-1" });
    outfitUpdate.mockResolvedValue({ id: "outfit-1", isFavorite: true });

    const result = await setOutfitFavoriteAction("outfit-1", true);

    expect(result.success).toBe(true);
    expect(outfitUpdate).toHaveBeenCalledWith({
      where: { id: "outfit-1" },
      data: { isFavorite: true },
    });
  });

  it("marks an owned outfit as worn and updates linked clothing usage", async () => {
    outfitFindFirst.mockResolvedValue({
      id: "outfit-1",
      items: [{ clothingItemId: "item-1" }, { clothingItemId: "item-2" }],
    });
    outfitUpdate.mockResolvedValue({ id: "outfit-1" });
    clothingItemUpdate.mockResolvedValue({});

    const result = await markOutfitWornAction("outfit-1");

    expect(result.success).toBe(true);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(outfitUpdate).toHaveBeenCalledWith({
      where: { id: "outfit-1" },
      data: { wornAt: expect.any(Date) },
    });
    expect(clothingItemUpdate).toHaveBeenCalledWith({
      where: { id: "item-1" },
      data: {
        wearCount: { increment: 1 },
        lastWornAt: expect.any(Date),
      },
    });
  });

  it("deletes an owned outfit", async () => {
    outfitFindFirst.mockResolvedValue({ id: "outfit-1" });
    outfitDelete.mockResolvedValue({ id: "outfit-1" });

    const result = await deleteOutfitAction("outfit-1");

    expect(result.success).toBe(true);
    expect(outfitDelete).toHaveBeenCalledWith({
      where: { id: "outfit-1" },
    });
  });
});
