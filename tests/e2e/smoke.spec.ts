import { test, expect } from "@playwright/test";
import path from "node:path";

const screenshotDir = path.join("tests", "screenshots", "output");

test.describe("phone spec comparison @screenshot", () => {
  test("register login and view phones", async ({ page }, testInfo) => {
    const code = process.env.REGISTRATION_CODE ?? "dev-invite";
    await page.goto("/register");
    await page.getByLabel(/Invite code/i).fill(code);
    await page.getByLabel(/^name$/i).fill("E2E User");
    await page.getByLabel(/Email/i).fill(`e2e-${Date.now()}@test.com`);
    await page.getByLabel(/^Password$/i).fill("password123");
    await page.getByRole("button", { name: /Create account/i }).click();
    await page.waitForURL("/");
    await page.screenshot({ path: path.join(screenshotDir, `${testInfo.project.name}-home.png`), fullPage: true });
    expect(await page.getByRole("heading", { name: "Phones" }).isVisible()).toBeTruthy();
  });
});
