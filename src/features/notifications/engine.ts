import { AppNotificationType, LaundryBatchStatus, TripStatus } from "@prisma/client";
import type {
  GeneratedReminder,
  ReminderGenerationInput,
} from "@/features/notifications/types";

function toDateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function parseTimeOfDay(value: string) {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  return {
    hours: Number.isFinite(hours) ? hours : 8,
    minutes: Number.isFinite(minutes) ? minutes : 0,
  };
}

function createSameDayTime(now: Date, time: string) {
  const { hours, minutes } = parseTimeOfDay(time);
  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function getHoursUntil(target: Date, now: Date) {
  return (target.getTime() - now.getTime()) / (1000 * 60 * 60);
}

function isLaundryStatusOpen(status: LaundryBatchStatus) {
  return status !== LaundryBatchStatus.RETURNED && status !== LaundryBatchStatus.CANCELLED;
}

export function generateReminderCandidates(
  input: ReminderGenerationInput,
): GeneratedReminder[] {
  const reminders: GeneratedReminder[] = [];
  const leadHours = Math.max(1, input.preferences.reminderLeadHours);

  if (input.preferences.laundryReminderEnabled) {
    for (const batch of input.laundryBatches) {
      if (!batch.expectedReturnAt || !isLaundryStatusOpen(batch.status)) {
        continue;
      }

      const hoursUntilReturn = getHoursUntil(batch.expectedReturnAt, input.now);

      if (hoursUntilReturn > leadHours) {
        continue;
      }

      const overdue = hoursUntilReturn < 0;
      reminders.push({
        dedupeKey: `laundry:${batch.id}:${toDateKey(batch.expectedReturnAt)}`,
        type: AppNotificationType.LAUNDRY_RETURN_REMINDER,
        title: overdue ? "Laundry return overdue" : "Laundry return due soon",
        message: overdue
          ? `${batch.name ?? "A batch"} from ${batch.vendorName ?? "your laundry vendor"} is overdue for return.`
          : `${batch.name ?? "A batch"} is expected back within ${leadHours} hours.`,
        href: "/dashboard/laundry",
        scheduledFor: batch.expectedReturnAt,
        metadata: {
          batchId: batch.id,
          overdue,
        },
      });
    }
  }

  if (input.preferences.tripPackingReminderEnabled) {
    for (const trip of input.trips) {
      if (!trip.startDate || trip.status === TripStatus.ARCHIVED) {
        continue;
      }

      const hoursUntilTrip = getHoursUntil(trip.startDate, input.now);

      if (hoursUntilTrip < 0 || hoursUntilTrip > leadHours) {
        continue;
      }

      reminders.push({
        dedupeKey: `trip:${trip.id}:${toDateKey(trip.startDate)}:${leadHours}`,
        type: AppNotificationType.TRIP_PACKING_REMINDER,
        title: "Trip packing reminder",
        message: `${trip.title} starts soon${trip.destination ? ` in ${trip.destination}` : ""}. Review your packing plan now.`,
        href: `/dashboard/packing/${trip.id}`,
        scheduledFor: trip.startDate,
        metadata: {
          tripId: trip.id,
        },
      });
    }
  }

  if (input.preferences.morningRecommendationReminderEnabled && input.availableItemCount >= 3) {
    const reminderTime = createSameDayTime(input.now, input.preferences.morningReminderTime);
    const hoursSinceReminderTime = getHoursUntil(input.now, reminderTime);

    if (hoursSinceReminderTime >= 0 && hoursSinceReminderTime <= 6) {
      reminders.push({
        dedupeKey: `morning:${toDateKey(input.now)}`,
        type: AppNotificationType.MORNING_RECOMMENDATION_REMINDER,
        title: "Your morning recommendation is ready",
        message: "Open Morning Quick Pick to choose what to wear with today’s live wardrobe context.",
        href: "/dashboard",
        scheduledFor: reminderTime,
        metadata: {
          date: toDateKey(input.now),
        },
      });
    }
  }

  return reminders.sort(
    (left, right) => left.scheduledFor.getTime() - right.scheduledFor.getTime(),
  );
}
