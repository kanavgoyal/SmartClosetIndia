import { db } from "@/lib/db";
import { getReminderScheduler } from "@/features/notifications/service";
import type { NotificationCenterItem } from "@/features/notifications/types";

function mapNotification(item: {
  id: string;
  type: NotificationCenterItem["type"];
  title: string;
  message: string;
  href: string | null;
  scheduledFor: Date | null;
  deliveredAt: Date | null;
  readAt: Date | null;
  dismissedAt: Date | null;
  createdAt: Date;
}): NotificationCenterItem {
  return item;
}

export async function getNotificationCenterData(userId: string): Promise<{
  unreadCount: number;
  items: NotificationCenterItem[];
}> {
  await getReminderScheduler().syncUserReminders(userId);

  const [unreadCount, notifications] = await Promise.all([
    db.appNotification.count({
      where: {
        userId,
        readAt: null,
        dismissedAt: null,
      },
    }),
    db.appNotification.findMany({
      where: {
        userId,
        dismissedAt: null,
      },
      orderBy: [{ readAt: "asc" }, { scheduledFor: "asc" }, { createdAt: "desc" }],
      take: 50,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        href: true,
        scheduledFor: true,
        deliveredAt: true,
        readAt: true,
        dismissedAt: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    unreadCount,
    items: notifications.map(mapNotification),
  };
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  await getReminderScheduler().syncUserReminders(userId);

  return db.appNotification.count({
    where: {
      userId,
      readAt: null,
      dismissedAt: null,
    },
  });
}
