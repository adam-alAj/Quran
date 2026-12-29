import { expect, test, type Route } from "@playwright/test";

const session = {
  userId: "00000000-0000-4000-8000-000000000001",
  roles: ["ADMIN"],
  permissions: [
    "admin.content-access",
    "admin.role-management",
    "admin.audit-read",
  ],
};

async function json(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function installAdminApi(
  page: Parameters<typeof test>[0] extends never
    ? never
    : import("@playwright/test").Page,
  expiredAfterLogin = false,
) {
  let sessionReads = 0;
  await page.route("http://localhost:3000/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/auth/web/csrf")) {
      await json(route, 200, { csrfToken: "test-csrf-token" });
      return;
    }
    if (url.pathname.endsWith("/auth/web/refresh")) {
      await json(route, 401, { code: "UNAUTHORIZED" });
      return;
    }
    if (url.pathname.endsWith("/auth/web/login")) {
      await json(route, 201, {
        accessToken: "test-admin-access-token",
        accessExpiresAt: new Date(Date.now() + 60_000).toISOString(),
        csrfToken: "test-csrf-token",
      });
      return;
    }
    if (url.pathname.endsWith("/admin/session")) {
      sessionReads += 1;
      if (expiredAfterLogin && sessionReads > 1) {
        await json(route, 401, { code: "UNAUTHORIZED" });
      } else {
        await json(route, 200, session);
      }
      return;
    }
    await json(route, 404, { code: "NOT_FOUND" });
  });
}

test("US-050-AC1 staff sign-in opens the protected admin workspace", async ({
  page,
}) => {
  await installAdminApi(page);
  await page.goto("/");
  await page.getByLabel("البريد الإلكتروني").fill("admin@example.test");
  await page.getByLabel("كلمة المرور", { exact: true }).fill("AdminTest123!");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(
    page.getByRole("heading", { name: "لوحة الإدارة" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "إدارة المحتوى" })).toBeVisible();
});

test("US-050-AC2 learner sign-in is denied", async ({ page }) => {
  await page.route("http://localhost:3000/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/auth/web/csrf")) {
      await json(route, 200, { csrfToken: "test-csrf-token" });
    } else if (url.pathname.endsWith("/auth/web/refresh")) {
      await json(route, 401, { code: "UNAUTHORIZED" });
    } else if (url.pathname.endsWith("/auth/web/login")) {
      await json(route, 403, { code: "FORBIDDEN" });
    } else {
      await json(route, 404, { code: "NOT_FOUND" });
    }
  });
  await page.goto("/");
  await page.getByLabel("البريد الإلكتروني").fill("learner@example.test");
  await page.getByLabel("كلمة المرور", { exact: true }).fill("LearnerTest123!");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page.getByRole("alert")).toContainText("لا يملك صلاحية");
  await expect(page.getByRole("heading", { name: "لوحة الإدارة" })).toHaveCount(
    0,
  );
});

test("US-050-AC3 an expired admin session requests re-authentication", async ({
  page,
}) => {
  await installAdminApi(page, true);
  await page.goto("/");
  await page.getByLabel("البريد الإلكتروني").fill("admin@example.test");
  await page.getByLabel("كلمة المرور", { exact: true }).fill("AdminTest123!");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(
    page.getByRole("heading", { name: "لوحة الإدارة" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "التحقق من الجلسة" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "أعد التحقق من هويتك" }),
  ).toBeVisible();
});
