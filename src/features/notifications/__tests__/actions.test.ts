import {
  dismissNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";

const requireCurrentUser = vi.fn();
const findFirst = vi.fn();
const update = vi.fn();
const updateMany = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    appNotification: {
      findFirst: (...args: unknown[]) => findFirst(...args),
      update: (...args: unknown[]) => update(...args),
      updateMany: (...args: unknown[]) => updateMany(...args),
    },
  },
}));

describe("notification actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
  });

  it("marks one notification as read", async () => {
    findFirst.mockResolvedValue({ id: "note-1" });
    update.mockResolvedValue({ id: "note-1" });

    const result = await markNotificationReadAction("note-1");

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalled();
  });

  it("dismisses one notification", async () => {
    findFirst.mockResolvedValue({ id: "note-1" });
    update.mockResolvedValue({ id: "note-1" });

    const result = await dismissNotificationAction("note-1");

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalled();
  });

  it("marks all notifications read", async () => {
    updateMany.mockResolvedValue({ count: 3 });

    const result = await markAllNotificationsReadAction();

    expect(result.success).toBe(true);
    expect(updateMany).toHaveBeenCalled();
  });
});
