"use server";

import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

function revalidateNotificationViews() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");
}

export async function markNotificationReadAction(notificationId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();

  const notification = await db.appNotification.findFirst({
    where: {
      id: notificationId,
      userId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!notification) {
    return errorResult("Notification not found.");
  }

  await db.appNotification.update({
    where: { id: notification.id },
    data: {
      readAt: new Date(),
    },
  });

  revalidateNotificationViews();
  return successResult("Notification marked as read.");
}

export async function dismissNotificationAction(notificationId: string): Promise<ActionResult> {
  const user = await requireCurrentUser();

  const notification = await db.appNotification.findFirst({
    where: {
      id: notificationId,
      userId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!notification) {
    return errorResult("Notification not found.");
  }

  await db.appNotification.update({
    where: { id: notification.id },
    data: {
      dismissedAt: new Date(),
      readAt: new Date(),
    },
  });

  revalidateNotificationViews();
  return successResult("Notification dismissed.");
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const user = await requireCurrentUser();

  await db.appNotification.updateMany({
    where: {
      userId: user.id,
      readAt: null,
      dismissedAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  revalidateNotificationViews();
  return successResult("All notifications marked as read.");
}
