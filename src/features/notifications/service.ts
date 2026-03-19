import { NotificationChannel } from "@prisma/client";
import { db } from "@/lib/db";
import { generateReminderCandidates } from "@/features/notifications/engine";
import type {
  GeneratedReminder,
  ReminderDeliveryChannel,
  ReminderGenerationInput,
} from "@/features/notifications/types";

class InAppReminderChannel implements ReminderDeliveryChannel {
  channel: NotificationChannel = NotificationChannel.IN_APP;

  async deliver(userId: string, reminders: GeneratedReminder[]) {
    await Promise.all(
      reminders.map((reminder) =>
        db.appNotification.upsert({
          where: {
            dedupeKey: reminder.dedupeKey,
          },
          create: {
            userId,
            type: reminder.type,
            channel: this.channel,
            dedupeKey: reminder.dedupeKey,
            title: reminder.title,
            message: reminder.message,
            href: reminder.href,
            scheduledFor: reminder.scheduledFor,
            deliveredAt: new Date(),
            metadata: reminder.metadata,
          },
          update: {
            title: reminder.title,
            message: reminder.message,
            href: reminder.href,
            scheduledFor: reminder.scheduledFor,
            metadata: reminder.metadata,
            deliveredAt: new Date(),
            dismissedAt: null,
          },
        }),
      ),
    );
  }
}

export interface ReminderScheduler {
  syncUserReminders(userId: string, input?: Partial<ReminderGenerationInput>): Promise<void>;
}

class WebReminderScheduler implements ReminderScheduler {
  constructor(private readonly channels: ReminderDeliveryChannel[]) {}

  async syncUserReminders(userId: string, partialInput?: Partial<ReminderGenerationInput>) {
    const input = partialInput?.preferences
      ? (partialInput as ReminderGenerationInput)
      : await loadReminderInput(userId);
    const reminders = generateReminderCandidates(input);

    await Promise.all(this.channels.map((channel) => channel.deliver(userId, reminders)));
  }
}

export async function loadReminderInput(userId: string): Promise<ReminderGenerationInput> {
  const [user, laundryBatches, trips, availableItemCount] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        preferences: {
          select: {
            laundryReminderEnabled: true,
            tripPackingReminderEnabled: true,
            morningRecommendationReminderEnabled: true,
            reminderLeadHours: true,
            morningReminderTime: true,
          },
        },
      },
    }),
    db.laundryBatch.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        vendorName: true,
        status: true,
        expectedReturnAt: true,
      },
    }),
    db.trip.findMany({
      where: { userId },
      select: {
        id: true,
        title: true,
        destination: true,
        startDate: true,
        status: true,
      },
    }),
    db.clothingItem.count({
      where: {
        userId,
        status: "AVAILABLE",
      },
    }),
  ]);

  return {
    preferences: {
      laundryReminderEnabled: user?.preferences?.laundryReminderEnabled ?? true,
      tripPackingReminderEnabled: user?.preferences?.tripPackingReminderEnabled ?? true,
      morningRecommendationReminderEnabled:
        user?.preferences?.morningRecommendationReminderEnabled ?? false,
      reminderLeadHours: user?.preferences?.reminderLeadHours ?? 24,
      morningReminderTime: user?.preferences?.morningReminderTime ?? "08:00",
    },
    laundryBatches,
    trips,
    availableItemCount,
    now: new Date(),
  };
}

let reminderScheduler: ReminderScheduler | null = null;

export function getReminderScheduler(): ReminderScheduler {
  if (!reminderScheduler) {
    reminderScheduler = new WebReminderScheduler([new InAppReminderChannel()]);
  }

  return reminderScheduler;
}
