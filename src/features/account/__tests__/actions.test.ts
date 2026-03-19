import {
  cancelAccountDeletionRequestAction,
  requestAccountDeletionAction,
} from "@/features/account/actions";

const requireCurrentUser = vi.fn();
const findUnique = vi.fn();
const upsert = vi.fn();
const update = vi.fn();
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    accountDeletionRequest: {
      findUnique: (...args: unknown[]) => findUnique(...args),
      upsert: (...args: unknown[]) => upsert(...args),
      update: (...args: unknown[]) => update(...args),
    },
  },
}));

describe("account deletion actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
  });

  it("creates a deletion request when confirmation is valid", async () => {
    upsert.mockResolvedValue({ id: "delete-1" });

    const result = await requestAccountDeletionAction({
      confirmation: "DELETE MY ACCOUNT",
      reason: "I want to close this account.",
    });

    expect(result.success).toBe(true);
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/settings");
  });

  it("rejects invalid confirmation text", async () => {
    const result = await requestAccountDeletionAction({
      confirmation: "DELETE",
      reason: "",
    });

    expect(result.success).toBe(false);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("cancels a pending deletion request", async () => {
    findUnique.mockResolvedValue({ id: "delete-1", status: "PENDING" });
    update.mockResolvedValue({ id: "delete-1" });

    const result = await cancelAccountDeletionRequestAction();

    expect(result.success).toBe(true);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
