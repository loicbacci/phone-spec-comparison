import { test, expect } from "@playwright/test";
import path from "node:path";
import { makeProcessorInput, makePhoneInput } from "../fixtures/factories";

const screenshotDir = path.join("tests", "screenshots", "output");
const inviteCode = "dev-invite";

async function registerAndLogin(page: import("@playwright/test").Page) {
  const email = `e2e-${Date.now()}@test.com`;
  const password = "password123";
  const authHeaders = { Origin: "http://localhost:5173" };
  const reg = await page.request.post("/api/register", {
    data: {
      email,
      password,
      name: "E2E User",
      registrationCode: inviteCode,
    },
    headers: authHeaders,
  });
  expect(reg.ok(), await reg.text()).toBeTruthy();
  await page.goto("/login");
  await page.getByLabel(/Email/i).fill(email);
  await page.getByLabel(/^Password$/i).fill(password);
  await page.getByRole("button", { name: /Login/i }).click();
  await expect(page.getByRole("heading", { name: "Phones" })).toBeVisible({ timeout: 15_000 });
  return email;
}

test.describe("phone spec comparison @screenshot", () => {
  test("register login and view phones", async ({ page }, testInfo) => {
    await registerAndLogin(page);
    await page.screenshot({
      path: path.join(screenshotDir, `${testInfo.project.name}-home.png`),
      fullPage: true,
    });
    await expect(page.getByRole("heading", { name: "Phones" })).toBeVisible();
  });

  test("register form UI", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Register" })).toBeVisible();
    await expect(page.getByLabel(/Invite code/i)).toBeVisible();
  });

  test("catalog compare flow", async ({ page }, testInfo) => {
    await registerAndLogin(page);

    const headers = { Origin: "http://localhost:5173" };
    const procRes = await page.request.post("/api/processors", {
      data: makeProcessorInput(),
      headers,
    });
    expect(procRes.ok(), await procRes.text()).toBeTruthy();
    const proc = await procRes.json();

    const phoneA = await page.request.post("/api/phones", {
      data: makePhoneInput({ processorId: proc.id, model: "Phone A", storageGb: 128, price: 300 }),
      headers,
    });
    const phoneB = await page.request.post("/api/phones", {
      data: makePhoneInput({ processorId: proc.id, model: "Phone B", storageGb: 256, price: 350 }),
      headers,
    });
    expect(phoneA.ok(), await phoneA.text()).toBeTruthy();
    expect(phoneB.ok(), await phoneB.text()).toBeTruthy();

    await page.getByPlaceholder("Search brand/model").fill("Phone");

    const isMobile = testInfo.project.name === "mobile";
    const rows = isMobile
      ? page.locator("div.md\\:hidden .card")
      : page.locator("div.hidden.md\\:block table tbody tr");

    await expect(rows.filter({ hasText: "Phone A" }).first()).toBeVisible({ timeout: 10_000 });
    await rows.filter({ hasText: "Phone A" }).first().locator("input.checkbox").check();
    await rows.filter({ hasText: "Phone B" }).first().locator("input.checkbox").check();
    await page.getByRole("button", { name: /Compare \(2\)/i }).click();
    await expect(page.getByRole("heading", { name: /Compare specs/i })).toBeVisible();

    await page.screenshot({
      path: path.join(screenshotDir, `${testInfo.project.name}-compare-full.png`),
      fullPage: true,
    });

    await page.getByRole("button", { name: "Differences" }).click();
    await page.screenshot({
      path: path.join(screenshotDir, `${testInfo.project.name}-compare-diff.png`),
      fullPage: true,
    });
    if (isMobile) {
      await expect(page.getByText("Storage / RAM").first()).toBeVisible();
    } else {
      await expect(page.getByRole("rowheader", { name: "Storage / RAM" })).toBeVisible();
    }
  });
});
