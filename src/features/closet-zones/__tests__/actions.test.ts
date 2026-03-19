import { ClosetZoneType } from "@prisma/client";
import {
  deleteClosetZoneAction,
  saveClosetZoneAction,
} from "@/features/closet-zones/actions";

const requireCurrentUser = vi.fn();
const findFirst = vi.fn();
const aggregate = vi.fn();
const create = vi.fn();
const update = vi.fn();
const deleteZone = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    closetZone: {
      findFirst: (...args: unknown[]) => findFirst(...args),
      aggregate: (...args: unknown[]) => aggregate(...args),
      create: (...args: unknown[]) => create(...args),
      update: (...args: unknown[]) => update(...args),
      delete: (...args: unknown[]) => deleteZone(...args),
    },
  },
}));

describe("closet zone actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
  });

  it("creates a zone with the next sort order", async () => {
    aggregate.mockResolvedValue({ _max: { sortOrder: 2 } });
    create.mockResolvedValue({ id: "zone-1" });

    const result = await saveClosetZoneAction({
      name: "Daily Rail",
      type: ClosetZoneType.HANGING,
      description: "Everyday workwear",
    });

    expect(result.success).toBe(true);
    expect(create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        name: "Daily Rail",
        type: ClosetZoneType.HANGING,
        description: "Everyday workwear",
        sortOrder: 3,
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet");
  });

  it("updates an owned zone", async () => {
    findFirst.mockResolvedValue({ id: "zone-1" });
    update.mockResolvedValue({ id: "zone-1" });

    const result = await saveClosetZoneAction({
      id: "zone-1",
      name: "Occasion Shelf",
      type: ClosetZoneType.SHELF,
      description: "Dressier pieces",
    });

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalledWith({
      where: { id: "zone-1" },
      data: {
        name: "Occasion Shelf",
        type: ClosetZoneType.SHELF,
        description: "Dressier pieces",
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet/zones/zone-1");
  });

  it("blocks deleting a zone with assigned items", async () => {
    findFirst.mockResolvedValue({
      id: "zone-1",
      isDefault: false,
      _count: {
        items: 2,
      },
    });

    const result = await deleteClosetZoneAction({ zoneId: "zone-1" });

    expect(result.success).toBe(false);
    expect(deleteZone).not.toHaveBeenCalled();
  });

  it("deletes an empty owned zone", async () => {
    findFirst.mockResolvedValue({
      id: "zone-1",
      isDefault: false,
      _count: {
        items: 0,
      },
    });
    deleteZone.mockResolvedValue({ id: "zone-1" });

    const result = await deleteClosetZoneAction({ zoneId: "zone-1" });

    expect(result.success).toBe(true);
    expect(deleteZone).toHaveBeenCalledWith({
      where: {
        id: "zone-1",
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/closet/zones/zone-1");
  });
});
