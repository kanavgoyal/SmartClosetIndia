import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignupForm } from "@/components/auth/signup-form";

const push = vi.fn();
const refresh = vi.fn();
const signIn = vi.fn();
const signUpAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    refresh,
  }),
}));

vi.mock("next-auth/react", () => ({
  signIn: (...args: unknown[]) => signIn(...args),
}));

vi.mock("@/features/auth/actions", () => ({
  signUpAction: (...args: unknown[]) => signUpAction(...args),
}));

describe("SignupForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows validation feedback when passwords do not match", async () => {
    const user = userEvent.setup();

    render(<SignupForm />);

    await user.type(screen.getByLabelText(/full name/i), "Riya Kapoor");
    await user.type(screen.getByLabelText(/email/i), "riya@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "ChangeMe123!");
    await user.type(screen.getByLabelText(/confirm password/i), "Mismatch123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(
      await screen.findByText((content) => content.includes("Passwords do not match.")),
    ).toBeInTheDocument();
    expect(signUpAction).not.toHaveBeenCalled();
  });

  it("creates an account and continues to onboarding", async () => {
    const user = userEvent.setup();
    signUpAction.mockResolvedValue({ success: true, message: "Account created." });
    signIn.mockResolvedValue({ ok: true, error: undefined });

    render(<SignupForm />);

    await user.type(screen.getByLabelText(/full name/i), "Riya Kapoor");
    await user.type(screen.getByLabelText(/email/i), "riya@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "ChangeMe123!");
    await user.type(screen.getByLabelText(/confirm password/i), "ChangeMe123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(signUpAction).toHaveBeenCalledWith({
      name: "Riya Kapoor",
      email: "riya@example.com",
      password: "ChangeMe123!",
      confirmPassword: "ChangeMe123!",
    });
    expect(signIn).toHaveBeenCalledWith("credentials", {
      email: "riya@example.com",
      password: "ChangeMe123!",
      redirect: false,
    });
    expect(push).toHaveBeenCalledWith("/onboarding");
    expect(refresh).toHaveBeenCalled();
  });
});
