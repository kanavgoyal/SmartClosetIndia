import { LaundryBatchStatus, TripStatus } from "@prisma/client";
import { generateReminderCandidates } from "@/features/notifications/engine";

describe("generateReminderCandidates", () => {
  const baseInput = {
    preferences: {
      laundryReminderEnabled: true,
      tripPackingReminderEnabled: true,
      morningRecommendationReminderEnabled: true,
      reminderLeadHours: 24,
      morningReminderTime: "08:00",
    },
    laundryBatches: [
      {
        id: "batch-1",
        name: "Friday dry clean",
        vendorName: "Fabric Care",
        status: LaundryBatchStatus.IN_SERVICE,
        expectedReturnAt: new Date(2026, 2, 20, 9, 0),
      },
    ],
    trips: [
      {
        id: "trip-1",
        title: "Delhi work trip",
        destination: "Delhi",
        startDate: new Date(2026, 2, 20, 10, 0),
        status: TripStatus.READY,
      },
    ],
    availableItemCount: 6,
    now: new Date(2026, 2, 19, 10, 30),
  };

  it("generates laundry, trip, and morning reminders when they are due", () => {
    const reminders = generateReminderCandidates(baseInput);

    expect(reminders.map((reminder) => reminder.type)).toEqual([
      "MORNING_RECOMMENDATION_REMINDER",
      "LAUNDRY_RETURN_REMINDER",
      "TRIP_PACKING_REMINDER",
    ]);
    expect(reminders[1]?.message).toMatch(/expected back within 24 hours/i);
    expect(reminders[2]?.href).toBe("/dashboard/packing/trip-1");
  });

  it("skips disabled channels and ignores non-due records", () => {
    const reminders = generateReminderCandidates({
      ...baseInput,
      preferences: {
        ...baseInput.preferences,
        laundryReminderEnabled: false,
        morningRecommendationReminderEnabled: false,
      },
      trips: [
        {
          ...baseInput.trips[0],
          startDate: new Date("2026-03-23T12:00:00.000Z"),
        },
      ],
    });

    expect(reminders).toHaveLength(0);
  });

  it("marks overdue laundry clearly and requires enough ready items for morning reminders", () => {
    const reminders = generateReminderCandidates({
      ...baseInput,
      availableItemCount: 2,
      laundryBatches: [
        {
          ...baseInput.laundryBatches[0],
          expectedReturnAt: new Date(2026, 2, 18, 10, 0),
        },
      ],
    });

    expect(reminders.some((reminder) => reminder.type === "MORNING_RECOMMENDATION_REMINDER")).toBe(false);
    const laundryReminder = reminders.find(
      (reminder) => reminder.type === "LAUNDRY_RETURN_REMINDER",
    );
    expect(laundryReminder?.title).toMatch(/overdue/i);
  });
});
