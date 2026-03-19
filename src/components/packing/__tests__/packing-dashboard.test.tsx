import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PackingDashboard } from "@/components/packing/packing-dashboard";

const refresh = vi.fn();
const createTripAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
  }),
}));

vi.mock("@/features/packing/actions", () => ({
  createTripAction: (...args: unknown[]) => createTripAction(...args),
}));

describe("PackingDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createTripAction.mockResolvedValue({ success: true, message: "Trip plan created." });
  });

  it("submits the create trip flow", async () => {
    const user = userEvent.setup();

    render(<PackingDashboard trips={[]} />);

    await user.type(screen.getByLabelText(/trip name/i), "Goa break");
    await user.type(screen.getByLabelText(/destination/i), "Goa");
    await user.type(screen.getByLabelText(/start date/i), "2026-04-10");
    await user.type(screen.getByLabelText(/end date/i), "2026-04-12");
    await user.click(screen.getByRole("button", { name: /^Vacation$/i }));
    await user.click(screen.getByRole("button", { name: /create trip plan/i }));

    expect(createTripAction).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Goa break",
        destination: "Goa",
        occasionMix: expect.arrayContaining(["Vacation"]),
      }),
    );
  });
});
