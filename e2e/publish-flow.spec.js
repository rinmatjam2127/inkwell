import { test, expect, devices } from "@playwright/test";

const viewports = [
  { name: "mobile", viewport: devices["iPhone 13"].viewport },
  { name: "desktop", viewport: { width: 1280, height: 800 } },
];

for (const viewport of viewports) {
  test.describe(`publish flow — ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport });

    test("a new user can register, publish, log out and log back in", async ({ page }, testInfo) => {
      const cryptoToken = Math.random().toString(36).substring(2, 10);
      const email = `e2e-${testInfo.project.name}-${viewport.name}-${cryptoToken}@example.com`;
      const password = "correcthorse";
      const displayName = "E2E Tester";
      const title = `Unique Post Content ${cryptoToken}`;

      // 1. Register through the UI
      await page.goto("http://localhost:5173/register");
      await page.getByLabel("Display name").fill(displayName);
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Register" }).click();
      await expect(page).toHaveURL("http://localhost:5173/");

      // Signed-in nav bar is visible
      await expect(page.getByText(`Signed in as ${displayName}`)).toBeVisible();

      // 2. Publish a post
      const writeLink = page.getByRole("link", { name: "Write", exact: true });
      await writeLink.scrollIntoViewIfNeeded();
      await writeLink.click();

      await page.getByLabel("Title").fill(title);
      await page.getByLabel("Body").fill("Published end to end.");

      const publishBtn = page.getByRole("button", { name: "Publish" });
      await publishBtn.scrollIntoViewIfNeeded();
      await publishBtn.click();

      // 3. Verify the post appears in the feed with its author
      await expect(page).toHaveURL("http://localhost:5173/");
      const heading = page.getByRole("heading", { name: title });
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toBeVisible();
      const postCard = page.locator("li").filter({ has: heading });
      await expect(postCard.getByText(`By ${displayName}`)).toBeVisible();

      // 4. Log out
      await page.getByRole("button", { name: "Log out" }).click();
      await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Register" })).toBeVisible();

      // 5. Log back in
      await page.getByRole("link", { name: "Log in" }).click();
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Log In" }).click();
      await expect(page).toHaveURL("http://localhost:5173/");
      await expect(page.getByText(`Signed in as ${displayName}`)).toBeVisible();
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
    });
  });
}
