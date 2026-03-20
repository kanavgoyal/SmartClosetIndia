import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "@/components/auth/login-form";

const push = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    refresh,
  }),
}));

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows an authentication error when no session is created", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ csrfToken: "csrf-token" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response("ok", { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), "demo@smartcloset.ai");
    await user.type(screen.getByLabelText(/^password$/i), "WrongPass123!");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(await screen.findByText(/incorrect email or password/i)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("submits valid credentials and redirects to the dashboard", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ csrfToken: "csrf-token" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response("ok", { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: { id: "user-1" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    render(<LoginForm defaultEmail="demo@smartcloset.ai" />);

    await user.type(screen.getByLabelText(/^password$/i), "ChangeMe123!");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/auth/csrf",
      expect.objectContaining({
        method: "GET",
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/auth/callback/credentials",
      expect.objectContaining({
        method: "POST",
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/auth/session",
      expect.objectContaining({
        method: "GET",
      }),
    );
    expect(push).toHaveBeenCalledWith("/dashboard");
    expect(refresh).toHaveBeenCalled();
  });

  it("shows a fallback error when authentication requests fail", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValue(new Error("Unexpected auth failure"));

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), "demo@smartcloset.ai");
    await user.type(screen.getByLabelText(/^password$/i), "ChangeMe123!");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(await screen.findByText(/sign in could not be completed right now/i)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
