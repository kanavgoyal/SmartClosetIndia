import { TripStatus, TripType } from "@prisma/client";
import {
  addManualTripPackingItemAction,
  createTripAction,
  updateTripPackingItemAction,
  updateTripStatusAction,
} from "@/features/packing/actions";

const requireCurrentUser = vi.fn();
const revalidatePath = vi.fn();
const getCurrentWeather = vi.fn();
const clothingItemFindMany = vi.fn();
const outfitFindMany = vi.fn();
const tripCreate = vi.fn();
const tripFindFirst = vi.fn();
const tripUpdate = vi.fn();
const tripPackingItemFindFirst = vi.fn();
const tripPackingItemCreate = vi.fn();
const tripPackingItemUpdate = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/weather", () => ({
  getWeatherService: () => ({
    getCurrentWeather: (...args: unknown[]) => getCurrentWeather(...args),
  }),
}));

vi.mock("@/lib/db", () => ({
  db: {
    clothingItem: {
      findMany: (...args: unknown[]) => clothingItemFindMany(...args),
    },
    outfit: {
      findMany: (...args: unknown[]) => outfitFindMany(...args),
    },
    trip: {
      create: (...args: unknown[]) => tripCreate(...args),
      findFirst: (...args: unknown[]) => tripFindFirst(...args),
      update: (...args: unknown[]) => tripUpdate(...args),
    },
    tripPackingItem: {
      findFirst: (...args: unknown[]) => tripPackingItemFindFirst(...args),
      create: (...args: unknown[]) => tripPackingItemCreate(...args),
      update: (...args: unknown[]) => tripPackingItemUpdate(...args),
    },
  },
}));

describe("packing actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
    getCurrentWeather.mockResolvedValue({
      weather: {
        city: "Goa",
        temperatureC: 30,
        condition: "clear",
        precipitation: false,
        fetchedAt: new Date("2026-04-10"),
        provider: "mock",
        stale: false,
      },
    });
    clothingItemFindMany.mockResolvedValue([
      {
        id: "top-1",
        name: "White tee",
        category: "TOP",
        status: "AVAILABLE",
        brand: null,
        favorite: true,
        wearCount: 1,
        seasonTags: ["Summer"],
        occasionTags: ["Vacation"],
        images: [],
      },
      {
        id: "bottom-1",
        name: "Khaki shorts",
        category: "BOTTOM",
        status: "AVAILABLE",
        brand: null,
        favorite: false,
        wearCount: 2,
        seasonTags: ["Summer"],
        occasionTags: ["Vacation"],
        images: [],
      },
      {
        id: "shoe-1",
        name: "Canvas sneaker",
        category: "FOOTWEAR",
        status: "AVAILABLE",
        brand: null,
        favorite: false,
        wearCount: 2,
        seasonTags: ["Summer"],
        occasionTags: ["Vacation"],
        images: [],
      },
    ]);
    outfitFindMany.mockResolvedValue([]);
  });

  it("creates a trip with generated packing items", async () => {
    tripCreate.mockResolvedValue({ id: "trip-1" });

    const result = await createTripAction({
      title: "Goa break",
      destination: "Goa",
      startDate: "2026-04-10",
      endDate: "2026-04-12",
      tripType: TripType.LEISURE,
      occasionMix: ["Vacation"],
      notes: "",
    });

    expect(result.success).toBe(true);
    expect(tripCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: "Goa break",
          destination: "Goa",
          tripType: TripType.LEISURE,
          status: "READY",
        }),
      }),
    );
  });

  it("updates a packing item", async () => {
    tripPackingItemFindFirst.mockResolvedValue({ id: "pack-1", tripId: "trip-1" });
    tripPackingItemUpdate.mockResolvedValue({ id: "pack-1" });

    const result = await updateTripPackingItemAction({
      itemId: "pack-1",
      quantity: 2,
      packed: true,
      notes: "Carry-on",
    });

    expect(result.success).toBe(true);
    expect(tripPackingItemUpdate).toHaveBeenCalledWith({
      where: { id: "pack-1" },
      data: {
        quantity: 2,
        packed: true,
        notes: "Carry-on",
      },
    });
  });

  it("adds a manual packing item and updates trip status", async () => {
    tripFindFirst.mockResolvedValue({ id: "trip-1" });
    tripPackingItemCreate.mockResolvedValue({ id: "pack-2" });
    tripUpdate.mockResolvedValue({ id: "trip-1" });

    const addResult = await addManualTripPackingItemAction({
      tripId: "trip-1",
      name: "Passport pouch",
      quantity: 1,
      notes: "Carry-on",
    });

    expect(addResult.success).toBe(true);
    expect(tripPackingItemCreate).toHaveBeenCalled();

    const statusResult = await updateTripStatusAction({
      tripId: "trip-1",
      status: TripStatus.ARCHIVED,
    });

    expect(statusResult.success).toBe(true);
    expect(tripUpdate).toHaveBeenCalledWith({
      where: { id: "trip-1" },
      data: { status: TripStatus.ARCHIVED },
    });
  });
});
