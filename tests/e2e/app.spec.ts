import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues, signInAsDemo } from "./helpers";

test("home page shows the tagline and passes an accessibility check", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Emotion");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test("signed-out visitors are sent to the login page from the library", async ({ page }) => {
  await page.goto("/library");
  await expect(page).toHaveURL(/\/login$/);
});

test("demo login, then create a playlist", async ({ page }) => {
  await signInAsDemo(page);
  await expect(page.getByText(/Welcome/)).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  const name = `E2E mix ${Date.now()}`;
  await page.getByLabel(/playlist name/i).first().fill(name);
  await page.getByRole("button", { name: /create/i }).first().click();
  await expect(page).toHaveURL(/\/playlist\//);
  await expect(page.getByRole("heading", { name })).toBeVisible();
});

test("features without a key show a friendly message instead of crashing", async ({ page }) => {
  await signInAsDemo(page);
  await page.goto("/rooms");
  await expect(page.getByText(/set up yet/i).first()).toBeVisible();
  await page.goto("/upload");
  await expect(page.getByText(/set up yet/i).first()).toBeVisible();
});

test("unknown pages show the 404 page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page skipped a beat" })).toBeVisible();
});
