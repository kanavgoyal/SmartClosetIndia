import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsSupportPanel } from "@/components/settings/settings-support-panel";

const refresh = vi.fn();
const signOut = vi.fn();
const requestDeletion = vi.fn();
const cancelDeletion = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("next-auth/react", () => ({
  signOut: (...args: unknown[]) => signOut(...args),
}));

vi.mock("@/features/account/actions", () => ({
  requestAccountDeletionAction: (...args: unknown[]) => requestDeletion(...args),
  cancelAccountDeletionRequestAction: (...args: unknown[]) => cancelDeletion(...args),
}));

describe("SettingsSupportPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requestDeletion.mockResolvedValue({ success: true, message: "Deletion request submitted." });
    cancelDeletion.mockResolvedValue({ success: true, message: "Deletion request cancelled." });
  });

  it("renders build information and signs out", async () => {
    const user = userEvent.setup();

    render(
      <SettingsSupportPanel
        appInfo={{ version: "0.1.0", environment: "test", nextVersion: "^15.2.0" }}
        dataStats={{ clothingItems: 12, outfits: 4, trips: 2 }}
        deletionRequest={null}
      />,
    );

    expect(screen.getByText(/app version/i)).toBeInTheDocument();
    expect(screen.getByText("0.1.0")).toBeInTheDocument();
    expect(screen.getByText(/12 clothing items, 4 outfits, 2 trips/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /log out/i }));
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/login" });
  });

  it("submits an account deletion request", async () => {
    const user = userEvent.setup();

    render(
      <SettingsSupportPanel
        appInfo={{ version: "0.1.0", environment: "test", nextVersion: "^15.2.0" }}
        dataStats={{ clothingItems: 12, outfits: 4, trips: 2 }}
        deletionRequest={null}
      />,
    );

    await user.type(screen.getByLabelText(/reason \(optional\)/i), "No longer needed.");
    await user.type(
      screen.getByLabelText(/type delete my account to request deletion/i),
      "DELETE MY ACCOUNT",
    );
    await user.click(screen.getByRole("button", { name: /request account deletion/i }));

    expect(requestDeletion).toHaveBeenCalledWith({
      confirmation: "DELETE MY ACCOUNT",
      reason: "No longer needed.",
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("renders and cancels a pending deletion request", async () => {
    const user = userEvent.setup();

    render(
      <SettingsSupportPanel
        appInfo={{ version: "0.1.0", environment: "test", nextVersion: "^15.2.0" }}
        dataStats={{ clothingItems: 12, outfits: 4, trips: 2 }}
        deletionRequest={{
          status: "PENDING",
          requestedAt: new Date("2026-03-18T10:00:00.000Z"),
          cancelledAt: null,
        }}
      />,
    );

    expect(screen.getByText(/deletion request pending/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel request/i }));

    expect(cancelDeletion).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
  });
});
