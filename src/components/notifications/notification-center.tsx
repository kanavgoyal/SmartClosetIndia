"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Bell, Briefcase, CheckCheck, Clock3, ExternalLink, Shirt, X } from "lucide-react";
import {
  dismissNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import type { NotificationCenterItem } from "@/features/notifications/types";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { notify } from "@/lib/toast";

type NotificationCenterProps = {
  unreadCount: number;
  items: NotificationCenterItem[];
};

function getNotificationIcon(type: NotificationCenterItem["type"]) {
  switch (type) {
    case "LAUNDRY_RETURN_REMINDER":
      return Shirt;
    case "TRIP_PACKING_REMINDER":
      return Briefcase;
    default:
      return Clock3;
  }
}

function formatDateTime(value: Date | null) {
  if (!value) {
    return "Now";
  }

  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

export function NotificationCenter({ unreadCount, items }: NotificationCenterProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [isPending, startTransition] = useTransition();

  const filteredItems = useMemo(
    () => items.filter((item) => (filter === "unread" ? !item.readAt : true)),
    [filter, items],
  );

  function markRead(notificationId: string) {
    startTransition(async () => {
      const result = await markNotificationReadAction(notificationId);
      if (!result.success) {
        notify.error("Could not update notification", result.message);
        return;
      }
      notify.success("Notification updated", result.message);
      router.refresh();
    });
  }

  function dismiss(notificationId: string) {
    startTransition(async () => {
      const result = await dismissNotificationAction(notificationId);
      if (!result.success) {
        notify.error("Could not dismiss notification", result.message);
        return;
      }
      notify.success("Notification dismissed", result.message);
      router.refresh();
    });
  }

  function markAllRead() {
    startTransition(async () => {
      const result = await markAllNotificationsReadAction();
      if (!result.success) {
        notify.error("Could not update notifications", result.message);
        return;
      }
      notify.success("Notifications updated", result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.96),rgba(255,255,255,0.74))]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Notification center</Badge>
                <Badge variant="outline">{unreadCount} unread</Badge>
              </div>
              <CardTitle className="mt-4 text-3xl tracking-tight">Stay ahead of wardrobe timing</CardTitle>
              <CardDescription className="mt-2 max-w-2xl">
                In-app reminders for laundry returns, trip packing deadlines, and optional morning recommendation check-ins.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={filter === "all" ? "default" : "outline"}
                onClick={() => setFilter("all")}
              >
                All
              </Button>
              <Button
                type="button"
                variant={filter === "unread" ? "default" : "outline"}
                onClick={() => setFilter("unread")}
              >
                Unread
              </Button>
              <Button type="button" variant="outline" onClick={markAllRead} disabled={isPending || unreadCount === 0}>
                <CheckCheck className="mr-2 h-4 w-4" />
                Mark all read
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {filteredItems.length ? (
        <div className="grid gap-4">
          {filteredItems.map((item) => {
            const Icon = getNotificationIcon(item.type);
            const unread = !item.readAt;

            return (
              <Card key={item.id} className={unread ? "border-primary/25" : undefined}>
                <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-start md:justify-between">
                  <div className="flex min-w-0 gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {unread ? <Badge>Unread</Badge> : <Badge variant="outline">Read</Badge>}
                        <Badge variant="outline">{item.type.replaceAll("_", " ").toLowerCase()}</Badge>
                      </div>
                      <h2 className="mt-3 text-lg font-semibold">{item.title}</h2>
                      <p className="mt-2 text-sm text-muted-foreground">{item.message}</p>
                      <p className="mt-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                        Scheduled {formatDateTime(item.scheduledFor)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {item.href ? (
                      <Button asChild type="button" variant="outline">
                        <Link href={item.href}>
                          Open
                          <ExternalLink className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    ) : null}
                    {unread ? (
                      <Button type="button" variant="outline" onClick={() => markRead(item.id)} disabled={isPending}>
                        Mark read
                      </Button>
                    ) : null}
                    <Button type="button" variant="ghost" onClick={() => dismiss(item.id)} disabled={isPending}>
                      <X className="mr-2 h-4 w-4" />
                      Dismiss
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={filter === "unread" ? "No unread reminders" : "No reminders yet"}
          description={
            filter === "unread"
              ? "You are caught up. New reminders will appear here as trip dates, laundry returns, and morning recommendation windows come due."
              : "Once reminder timing conditions are met, in-app notifications will appear here."
          }
          icon={Bell}
        />
      )}
    </div>
  );
}
