import { ClothingItemStatus } from "@prisma/client";
import { render, screen } from "@testing-library/react";
import { HomeDashboard } from "@/components/dashboard/home-dashboard";
import type { HomeDashboardData } from "@/features/dashboard/queries";

function buildData(overrides?: Partial<HomeDashboardData>): HomeDashboardData {
  return {
    profile: {
      name: "Kanav",
      city: "Bengaluru",
    },
    weatherSummary: "24C / cloudy",
    recommendation: {
      title: "Soft office rotation",
      occasion: "Office",
      confidenceScore: 88,
      reasons: [
        "Matches today’s office context directly.",
        "Uses available favorites without over-rotating them.",
      ],
      itemCount: 4,
      sourceLabel: "Saved outfit",
      backupTitle: "Backup office look",
    },
    wardrobeStats: {
      totalItems: 24,
      availableItems: 18,
      favoriteItems: 6,
      zoneCount: 4,
    },
    laundry: {
      activeBatchCount: 2,
      delayedBatchCount: 1,
      activeItemCount: 5,
    },
    savedOutfits: {
      totalCount: 8,
      favoritesCount: 3,
      items: [
        {
          id: "outfit-1",
          name: "Monday tailoring",
          occasion: "Office",
          isFavorite: true,
          wornAt: new Date("2026-03-18T00:00:00.000Z"),
          itemCount: 4,
        },
      ],
    },
    underusedItems: [
      {
        id: "item-1",
        name: "Taupe overshirt",
        category: "OUTERWEAR",
        wearCount: 0,
        status: ClothingItemStatus.AVAILABLE,
        imageUrl: null,
      },
    ],
    shopping: {
      gapCount: 2,
      gaps: [
        {
          category: "OUTERWEAR",
          title: "A layer would increase versatility",
          severity: "medium",
          reason: "A light layer would increase weather coverage.",
        },
      ],
    },
    packing: {
      activeTripCount: 1,
      nextTrip: {
        id: "trip-1",
        title: "Delhi work trip",
        destination: "Delhi",
        startDate: new Date("2026-03-24T00:00:00.000Z"),
        endDate: new Date("2026-03-27T00:00:00.000Z"),
        itemCount: 11,
        packedCount: 4,
      },
    },
    ...overrides,
  };
}

describe("HomeDashboard", () => {
  it("renders live command-center sections and quick links", () => {
    render(<HomeDashboard data={buildData()} />);

    expect(screen.getByText(/live wardrobe command center/i)).toBeInTheDocument();
    expect(screen.getByText(/soft office rotation/i)).toBeInTheDocument();
    expect(screen.getAllByText(/24C \/ cloudy/i)).toHaveLength(2);
    expect(screen.getByText(/wardrobe stats/i)).toBeInTheDocument();
    expect(screen.getByText(/underused items/i)).toBeInTheDocument();
    expect(screen.getByText(/shopping gap alerts/i)).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /open trip plan/i })).toHaveAttribute(
      "href",
      "/dashboard/packing/trip-1",
    );
    expect(screen.getByRole("link", { name: /add item/i })).toHaveAttribute(
      "href",
      "/dashboard/closet",
    );
  });

  it("renders low-data empty states when recommendation, outfits, shopping, and packing are sparse", () => {
    render(
      <HomeDashboard
        data={buildData({
          recommendation: null,
          savedOutfits: {
            totalCount: 0,
            favoritesCount: 0,
            items: [],
          },
          underusedItems: [],
          shopping: {
            gapCount: 0,
            gaps: [],
          },
          packing: {
            activeTripCount: 0,
            nextTrip: null,
          },
        })}
      />,
    );

    expect(screen.getByText(/no recommendation yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no saved outfits yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no underused items flagged/i)).toBeInTheDocument();
    expect(screen.getByText(/no urgent shopping gaps/i)).toBeInTheDocument();
    expect(screen.getByText(/no active trip plan/i)).toBeInTheDocument();
  });
});
