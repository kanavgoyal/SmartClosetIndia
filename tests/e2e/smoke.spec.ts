import { expect, test } from "@playwright/test";

test("loads the landing page", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /build a smarter relationship/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /create account/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /^sign in$/i })).toBeVisible();
});

test("redirects protected dashboard traffic to login", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: /sign in to your personal asset intelligence workspace/i })).toBeVisible();
});

test("shows login validation errors", async ({ page }) => {
  await page.goto("/login");

  await page.getByLabel("Email").fill("bad-email");
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: /continue/i }).click();

  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Password must be at least 8 characters.")).toBeVisible();
});

test("shows signup password confirmation validation", async ({ page }) => {
  await page.goto("/signup");

  await page.getByLabel("Full name").fill("Riya Kapoor");
  await page.getByLabel("Email").fill("riya@example.com");
  await page.getByLabel(/^Password$/).fill("ChangeMe123!");
  await page.getByLabel(/^Confirm password$/).fill("Mismatch123!");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page.getByText("Passwords do not match.")).toBeVisible();
});
