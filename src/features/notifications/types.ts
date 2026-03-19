import type {
  AppNotificationType,
  NotificationChannel,
  TripStatus,
  LaundryBatchStatus,
} from "@prisma/client";

export type ReminderPreferenceSnapshot = {
  laundryReminderEnabled: boolean;
  tripPackingReminderEnabled: boolean;
  morningRecommendationReminderEnabled: boolean;
  reminderLeadHours: number;
  morningReminderTime: string;
};

export type ReminderLaundryBatch = {
  id: string;
  name: string | null;
  vendorName: string | null;
  status: LaundryBatchStatus;
  expectedReturnAt: Date | null;
};

export type ReminderTrip = {
  id: string;
  title: string;
  destination: string | null;
  startDate: Date | null;
  status: TripStatus;
};

export type GeneratedReminder = {
  dedupeKey: string;
  type: AppNotificationType;
  title: string;
  message: string;
  href: string | null;
  scheduledFor: Date;
  metadata?: Record<string, string | number | boolean | null>;
};

export type ReminderGenerationInput = {
  preferences: ReminderPreferenceSnapshot;
  laundryBatches: ReminderLaundryBatch[];
  trips: ReminderTrip[];
  availableItemCount: number;
  now: Date;
};

export type ReminderDeliveryChannel = {
  channel: NotificationChannel;
  deliver(userId: string, reminders: GeneratedReminder[]): Promise<void>;
};

export type NotificationCenterItem = {
  id: string;
  type: AppNotificationType;
  title: string;
  message: string;
  href: string | null;
  scheduledFor: Date | null;
  deliveredAt: Date | null;
  readAt: Date | null;
  dismissedAt: Date | null;
  createdAt: Date;
};
