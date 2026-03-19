import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationCenter } from "@/components/notifications/notification-center";

const markReadAction = vi.fn();
const dismissAction = vi.fn();
const markAllAction = vi.fn();
const refresh = vi.fn();

vi.mock("@/features/notifications/actions", () => ({
  markNotificationReadAction: (...args: unknown[]) => markReadAction(...args),
  dismissNotificationAction: (...args: unknown[]) => dismissAction(...args),
  markAllNotificationsReadAction: (...args: unknown[]) => markAllAction(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

describe("NotificationCenter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    markReadAction.mockResolvedValue({ success: true, message: "Notification marked as read." });
    dismissAction.mockResolvedValue({ success: true, message: "Notification dismissed." });
    markAllAction.mockResolvedValue({ success: true, message: "All notifications marked as read." });
  });

  it("renders notifications and supports unread filtering and actions", async () => {
    const user = userEvent.setup();

    render(
      <NotificationCenter
        unreadCount={1}
        items={[
          {
            id: "note-1",
            type: "TRIP_PACKING_REMINDER",
            title: "Trip packing reminder",
            message: "Delhi work trip starts soon.",
            href: "/dashboard/packing/trip-1",
            scheduledFor: new Date("2026-03-20T12:00:00.000Z"),
            deliveredAt: new Date("2026-03-19T08:00:00.000Z"),
            readAt: null,
            dismissedAt: null,
            createdAt: new Date("2026-03-19T08:00:00.000Z"),
          },
          {
            id: "note-2",
            type: "LAUNDRY_RETURN_REMINDER",
            title: "Laundry return due soon",
            message: "Friday dry clean is expected back today.",
            href: "/dashboard/laundry",
            scheduledFor: new Date("2026-03-19T18:00:00.000Z"),
            deliveredAt: new Date("2026-03-19T08:00:00.000Z"),
            readAt: new Date("2026-03-19T09:00:00.000Z"),
            dismissedAt: null,
            createdAt: new Date("2026-03-19T08:00:00.000Z"),
          },
        ]}
      />,
    );

    expect(screen.getAllByText(/trip packing reminder/i)).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: /unread/i }));
    expect(screen.queryByText(/friday dry clean is expected back today/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /mark read/i }));
    expect(markReadAction).toHaveBeenCalledWith("note-1");

    await user.click(screen.getByRole("button", { name: /mark all read/i }));
    expect(markAllAction).toHaveBeenCalled();
  });
});
