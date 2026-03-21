import { expect, test, type Page } from "@playwright/test";

const SEEDED_USER_EMAIL = "demo@smartcloset.ai";
const SEEDED_USER_PASSWORD = "ChangeMe123!";

test.describe.configure({ mode: "serial" });
test.setTimeout(60_000);

async function loginAsSeededUser(page: Page) {
  const request = page.context().request;
  const csrfResponse = await request.get("/api/auth/csrf");
  expect(csrfResponse.ok()).toBeTruthy();

  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };
  const callbackResponse = await request.post("/api/auth/callback/credentials", {
    form: {
      email: SEEDED_USER_EMAIL,
      password: SEEDED_USER_PASSWORD,
      csrfToken,
      callbackUrl: "http://localhost:3000/dashboard",
      json: "true",
    },
  });

  expect([200, 302]).toContain(callbackResponse.status());

  const sessionResponse = await request.get("/api/auth/session");
  expect(sessionResponse.ok()).toBeTruthy();

  const session = (await sessionResponse.json()) as {
    user?: {
      email?: string;
      id?: string;
    };
  };

  expect(session.user?.email).toBe(SEEDED_USER_EMAIL);

  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("seeded user can establish a session and see a populated dashboard", async ({ page }) => {
  await loginAsSeededUser(page);

  await expect(page.getByRole("heading", { name: /live wardrobe command center/i })).toBeVisible();
  await expect(page.getByText("Today's recommendation", { exact: true })).toBeVisible();
  await expect(page.getByText(/weather snapshot/i)).toBeVisible();
  await expect(page.getByText(/wardrobe stats/i)).toBeVisible();
  await expect(page.getByText(/laundry and availability/i)).toBeVisible();
  await expect(page.getByText(/saved outfits/i)).toBeVisible();
  await expect(page.getByText(/shopping gap alerts/i)).toBeVisible();
  await expect(page.getByText(/trip and packing entry points/i)).toBeVisible();
});

test("seeded user can browse and filter the closet", async ({ page }) => {
  await loginAsSeededUser(page);
  await page.goto("/dashboard/closet", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: /add and manage clothing items/i })).toBeVisible();
  await expect(page.getByText(/wardrobe browser/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /add item/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /details/i }).first()).toBeVisible();

  const searchInput = page.getByPlaceholder(/search by item, color, brand, pattern/i);
  await searchInput.fill("zzzz-no-match");
  await page.waitForURL(/q=zzzz-no-match/);
  await expect(page.getByText(/no matching items/i)).toBeVisible();

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page.getByRole("link", { name: /details/i }).first()).toBeVisible();
});

test("seeded user can open outfits and navigate into outfit detail", async ({ page }) => {
  await loginAsSeededUser(page);
  await page.goto("/dashboard/outfits", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: /build and reuse outfits/i })).toBeVisible();
  await expect(page.getByText(/saved outfits/i)).toBeVisible();
  await expect(page.getByPlaceholder(/search outfits by name, occasion, or notes/i)).toBeVisible();

  const firstOutfitLink = page.getByRole("link", { name: /view details/i }).first();
  await expect(firstOutfitLink).toBeVisible();
  await firstOutfitLink.click();

  await expect(page).toHaveURL(/\/dashboard\/outfits\/.+/);
  await expect(page.getByText(/outfit composition/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /mark wore this/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /edit outfit/i })).toBeVisible();
});

test("seeded user can review laundry dashboard and batch detail", async ({ page }) => {
  await loginAsSeededUser(page);
  await page.goto("/dashboard/laundry", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: /manage laundry and return cycles/i })).toBeVisible();
  await expect(page.getByText(/create a laundry batch/i)).toBeVisible();
  await expect(page.getByText(/laundry dashboard/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /^active$/i })).toBeVisible();

  const firstBatchLink = page.getByRole("link", { name: /view batch/i }).first();
  await expect(firstBatchLink).toBeVisible();
  await firstBatchLink.click();

  await expect(page).toHaveURL(/\/dashboard\/laundry\/.+/);
  await expect(page.getByText(/batch actions/i)).toBeVisible();
  await expect(page.getByText(/batch items/i)).toBeVisible();
});

test("seeded user can open packing dashboard and trip detail", async ({ page }) => {
  await loginAsSeededUser(page);
  await page.goto("/dashboard/packing", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: /trip planner and packing/i })).toBeVisible();
  await expect(page.getByText(/create a trip plan/i)).toBeVisible();
  await expect(page.getByText(/saved trip plans/i)).toBeVisible();

  const firstTripLink = page.getByRole("link", { name: /open plan/i }).first();
  await expect(firstTripLink).toBeVisible();
  await firstTripLink.click();

  await expect(page).toHaveURL(/\/dashboard\/packing\/.+/);
  await expect(page.getByText(/packing list/i)).toBeVisible();
  await expect(page.getByText(/trip signals/i)).toBeVisible();
  await expect(page.getByText(/excluded items/i)).toBeVisible();
});

test("seeded user can review shopping intelligence and wishlist guidance", async ({ page }) => {
  await loginAsSeededUser(page);
  await page.goto("/dashboard/shopping", { waitUntil: "domcontentloaded" });

  await expect(page.getByText(/shopping intelligence/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wardrobe gaps", exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /buy-with-purpose recommendations/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /duplicate warnings and compatibility/i }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /add to wishlist|save changes|add to wishlist/i }).first()).toBeVisible();
});

test("seeded user can prepare an outfit selection and confirm recommendations", async ({
  page,
}) => {
  await loginAsSeededUser(page);

  const itemName = "White Oxford Shirt";

  await page.goto("/dashboard/outfits", { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder(/search wardrobe items/i).fill(itemName);
  await page
    .getByRole("button", { name: /White Oxford Shirt TOP AVAILABLE/i })
    .click();
  await expect(page.getByText(itemName).last()).toBeVisible();

  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("Today's recommendation", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /open outfits/i })).toBeVisible();
});
