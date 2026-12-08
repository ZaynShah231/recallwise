import { expect, test, type Page } from "@playwright/test";
import { deleteUser, latestLoginLink, uniqueEmail } from "./helpers";

async function signIn(page: Page, email: string) {
  await page.goto("/login?mode=signup");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByTestId("login-sent")).toContainText(email);
  const link = await latestLoginLink(email);
  await page.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  await page.getByRole("button", { name: "Continue" }).click();
}

test("public check finds a real recall without signing up @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Check for recalls before you list");
  await page.getByLabel("Brand").fill("Anker");
  await page.getByLabel(/Model number/).fill("A3305");
  await page.getByRole("button", { name: "Check for recalls" }).click();
  await expect(page).toHaveURL(/\/check\?/);
  await expect(page.getByTestId("result-heading")).toContainText("1 possible recall match");
  const card = page.getByTestId("recall-card").first();
  await expect(card).toContainText("Strong match");
  await expect(card).toContainText("AnkerWork");
  await card.getByRole("link", { name: "Details & remedy" }).click();
  await expect(page.getByRole("heading", { name: "What to do (remedy)" })).toBeVisible();
});

test("a check with no match says so honestly", async ({ page }) => {
  await page.goto("/check?brand=Zzqxv&model=QQ999Z");
  await expect(page.getByTestId("result-heading")).toHaveText("No matching recalls found");
  await expect(page.getByText("No result does not mean an item is safe")).toBeVisible();
});

test("private pages require sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test("sign up, onboard, check, watch, review, log, settings", async ({ page }) => {
  const email = uniqueEmail("e2e");
  try {
    await signIn(page, email);

    // Onboarding sets up the return trigger (categories, alerts, digest day).
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByLabel(/Electronics & batteries/).check();
    await page.getByLabel("Send my digest on").selectOption("4");
    await page.getByRole("button", { name: "Save and go to my dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard\?welcome=1/);
    await expect(page.getByText("You're set up.")).toBeVisible();

    // Check an item from the dashboard, then watch it.
    await page.getByLabel("Brand").fill("Britax");
    await page.getByLabel(/Model number/).fill("E1D197A");
    await page.getByLabel("What is it?").fill("car seat");
    await page.getByRole("button", { name: "Check for recalls" }).click();
    await expect(page.getByTestId("result-heading")).toContainText("possible recall match");
    await expect(page.getByTestId("recall-card").first()).toContainText("NHTSA");
    await page.getByRole("button", { name: "Watch this item for new recalls" }).click();
    await expect(page.getByTestId("item-added")).toContainText("possible match");

    // Review the match.
    await page.getByRole("button", { name: "It's this recall" }).first().click();
    await expect(page.getByRole("heading", { name: /Confirmed recalls/ })).toBeVisible();

    // Item list and check log.
    await page.getByRole("link", { name: "Watched items" }).click();
    await expect(page.getByRole("cell", { name: /car seat/ })).toBeVisible();
    await expect(page.getByText("1 confirmed")).toBeVisible();
    await page.getByRole("link", { name: "Check log" }).click();
    await expect(page.getByRole("cell", { name: /Britax · E1D197A/ })).toBeVisible();
    const download = await page.request.get("/api/export/checks");
    expect(download.status()).toBe(200);
    expect(await download.text()).toContain("NHTSA:24C001000");

    // Settings persist.
    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByLabel(/Weekly digest/).uncheck();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
    await expect(page.getByLabel(/Weekly digest/)).not.toBeChecked();

    // Free users can't import a spreadsheet; billing explains payments aren't set up locally.
    await page.getByRole("link", { name: "Plan" }).click();
    await expect(page.getByRole("heading", { name: "Plan & billing" })).toBeVisible();
    await expect(page.getByText(/checks used this month/)).toContainText("1 of 20");

    // Non-admins can't open the admin page.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/");
  } finally {
    await deleteUser(email);
  }
});

test("admin sees real metrics", async ({ page }) => {
  const email = "admin@example.com"; // listed in ADMIN_EMAILS in .env
  await deleteUser(email);
  try {
    await signIn(page, email);
    await page.getByRole("button", { name: "Save and go to my dashboard" }).click();
    await page.getByRole("link", { name: "Admin" }).click();
    await expect(page.getByRole("heading", { name: "Admin", exact: true })).toBeVisible();
    await expect(page.getByText("Day 7 retention")).toBeVisible();
    await expect(page.getByRole("cell", { name: "CPSC" })).toBeVisible();
  } finally {
    await deleteUser(email);
  }
});

test("delete account removes the user", async ({ page }) => {
  const email = uniqueEmail("delete");
  await signIn(page, email);
  await page.getByRole("button", { name: "Save and go to my dashboard" }).click();
  await page.goto("/settings");
  await page.getByLabel(/Type delete to confirm/).fill("delete");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/\/\?deleted=1/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
