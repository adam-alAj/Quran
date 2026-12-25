import { expect, test } from "@playwright/test";

test("admin root renders in Arabic RTL", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { name: "مساحة الإدارة" }),
  ).toBeVisible();
});
