import { ClosetCategory, ClosetZoneType, ClothingImageSource, ClothingItemStatus } from "@prisma/client";
import {
  archiveClothingItemAction,
  deleteClothingItemAction,
  saveClothingItemAction,
  setClothingItemFavoriteAction,
} from "@/features/wardrobe/actions";

const requireCurrentUser = vi.fn();
const findFirst = vi.fn();
const update = vi.fn();
const deleteItem = vi.fn();
const deleteObject = vi.fn();
const createClothingItemAggregate = vi.fn();
const updateClothingItemAggregate = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    clothingItem: {
      findFirst: (...args: unknown[]) => findFirst(...args),
      update: (...args: unknown[]) => update(...args),
      delete: (...args: unknown[]) => deleteItem(...args),
    },
  },
}));

vi.mock("@/lib/storage", () => ({
  getImageStorageProvider: () => ({
    deleteObject: (...args: unknown[]) => deleteObject(...args),
  }),
}));

vi.mock("@/features/wardrobe/service", () => ({
  createClothingItemAggregate: (...args: unknown[]) => createClothingItemAggregate(...args),
  updateClothingItemAggregate: (...args: unknown[]) => updateClothingItemAggregate(...args),
}));

describe("saveClothingItemAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a clothing item when the payload is valid", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    createClothingItemAggregate.mockResolvedValue({ id: "item-1" });

    const result = await saveClothingItemAction({
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      subcategory: "Oxford shirt",
      brand: "Uniqlo",
      color: "Stone",
      pattern: "Solid",
      fabric: "Cotton",
      size: "M",
      fit: "Regular",
      occasion: "Office",
      season: "All season",
      notes: "Reliable office staple",
      careNotes: "Cold wash",
      price: 2499,
      purchaseDate: "2026-03-01",
      status: ClothingItemStatus.AVAILABLE,
      zoneId: "",
      zoneName: "Everyday Rail",
      zoneType: ClosetZoneType.HANGING,
      images: [
        {
          url: "https://example.com/shirt.jpg",
          storageKey: "uploads/wardrobe/user-1/shirt.jpg",
          filename: "shirt.jpg",
          mimeType: "image/jpeg",
          bytes: 1024,
          width: 1200,
          height: 1600,
          source: ClothingImageSource.USER_UPLOAD,
          isPrimary: true,
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(createClothingItemAggregate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        name: "Stone Oxford Shirt",
        category: ClosetCategory.TOP,
        zoneName: "Everyday Rail",
        imageUrls: expect.arrayContaining([
          expect.objectContaining({
            storageKey: "uploads/wardrobe/user-1/shirt.jpg",
          }),
        ]),
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet");
  });

  it("updates an existing clothing item owned by the current user", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue({ id: "item-1", status: ClothingItemStatus.AVAILABLE });
    updateClothingItemAggregate.mockResolvedValue({ id: "item-1" });

    const result = await saveClothingItemAction({
      id: "item-1",
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      subcategory: "Oxford shirt",
      brand: "Uniqlo",
      color: "Stone",
      pattern: "Solid",
      fabric: "Cotton",
      size: "M",
      fit: "Regular",
      occasion: "Office",
      season: "All season",
      notes: "Updated notes",
      careNotes: "Cold wash",
      price: 2799,
      purchaseDate: "2026-03-02",
      status: ClothingItemStatus.AVAILABLE,
      zoneId: "zone-1",
      zoneName: "",
      zoneType: ClosetZoneType.HANGING,
      images: [
        {
          url: "https://example.com/shirt.jpg",
          storageKey: "uploads/wardrobe/user-1/shirt.jpg",
          filename: "shirt.jpg",
          mimeType: "image/jpeg",
          bytes: 1024,
          width: 1200,
          height: 1600,
          source: ClothingImageSource.USER_UPLOAD,
          isPrimary: true,
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: "item-1",
        userId: "user-1",
      },
      select: { id: true, status: true },
    });
    expect(updateClothingItemAggregate).toHaveBeenCalledWith(
      "item-1",
      expect.objectContaining({
        userId: "user-1",
        notes: "Updated notes",
        zoneId: "zone-1",
        imageUrls: expect.arrayContaining([
          expect.objectContaining({
            storageKey: "uploads/wardrobe/user-1/shirt.jpg",
          }),
        ]),
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet");
  });

  it("returns a user-safe error when updating a missing item", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue(null);

    const result = await saveClothingItemAction({
      id: "missing-item",
      name: "Stone Oxford Shirt",
      category: ClosetCategory.TOP,
      subcategory: "",
      brand: "",
      color: "",
      pattern: "",
      fabric: "",
      size: "",
      fit: "",
      occasion: "",
      season: "",
      notes: "",
      careNotes: "",
      price: "",
      purchaseDate: "",
      status: ClothingItemStatus.AVAILABLE,
      zoneId: "zone-1",
      zoneName: "",
      zoneType: ClosetZoneType.HANGING,
      images: [],
    });

    expect(result.success).toBe(false);
    expect(updateClothingItemAggregate).not.toHaveBeenCalled();
  });

  it("updates favorite state for an owned clothing item", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue({ id: "item-1" });
    update.mockResolvedValue({ id: "item-1", favorite: true });

    const result = await setClothingItemFavoriteAction("item-1", true);

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalledWith({
      where: { id: "item-1" },
      data: { favorite: true },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet");
  });

  it("archives an owned clothing item safely", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue({ id: "item-1" });
    findFirst.mockResolvedValue({ id: "item-1", status: ClothingItemStatus.AVAILABLE });
    update.mockResolvedValue({ id: "item-1", status: "RETIRED" });

    const result = await archiveClothingItemAction("item-1");

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalledWith({
      where: { id: "item-1" },
      data: { status: "RETIRED", statusUpdatedAt: expect.any(Date) },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet/item-1");
  });

  it("deletes an owned clothing item and cleans up stored images", async () => {
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue({
      id: "item-1",
      images: [{ storageKey: "uploads/wardrobe/user-1/item-1.jpg" }],
    });
    deleteItem.mockResolvedValue({ id: "item-1" });
    deleteObject.mockResolvedValue(undefined);

    const result = await deleteClothingItemAction("item-1");

    expect(result.success).toBe(true);
    expect(deleteItem).toHaveBeenCalledWith({
      where: { id: "item-1" },
    });
    expect(deleteObject).toHaveBeenCalledWith({
      userId: "user-1",
      storageKey: "uploads/wardrobe/user-1/item-1.jpg",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet/item-1");
  });
});
