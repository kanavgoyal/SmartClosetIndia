import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "@/components/auth/login-form";

const push = vi.fn();
const refresh = vi.fn();
const signIn = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    refresh,
  }),
}));

vi.mock("next-auth/react", () => ({
  signIn: (...args: unknown[]) => signIn(...args),
}));

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows an authentication error when sign-in fails", async () => {
    const user = userEvent.setup();
    signIn.mockResolvedValue({ ok: false, error: "CredentialsSignin" });

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), "demo@smartcloset.ai");
    await user.type(screen.getByLabelText(/^password$/i), "WrongPass123!");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(await screen.findByText(/incorrect email or password/i)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("submits valid credentials and redirects to the dashboard", async () => {
    const user = userEvent.setup();
    signIn.mockResolvedValue({ ok: true, error: undefined });

    render(<LoginForm defaultEmail="demo@smartcloset.ai" />);

    await user.type(screen.getByLabelText(/^password$/i), "ChangeMe123!");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(signIn).toHaveBeenCalledWith("credentials", {
      email: "demo@smartcloset.ai",
      password: "ChangeMe123!",
      redirect: false,
    });
    expect(push).toHaveBeenCalledWith("/dashboard");
    expect(refresh).toHaveBeenCalled();
  });
});
