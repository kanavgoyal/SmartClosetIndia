import { Bell } from "lucide-react";
import { redirect } from "next/navigation";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { PageContainer } from "@/components/shared/page-container";
import { EmptyState } from "@/components/states/empty-state";
import { getNotificationCenterData } from "@/features/notifications/queries";
import { getCurrentUser } from "@/lib/auth/session";

export default async function NotificationsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getNotificationCenterData(user.id);

  return (
    <PageContainer className="space-y-6">
      {user ? (
        <NotificationCenter unreadCount={data.unreadCount} items={data.items} />
      ) : (
        <EmptyState
          title="Sign in required"
          description="Your in-app reminders appear once your account session is active."
          icon={Bell}
        />
      )}
    </PageContainer>
  );
}
