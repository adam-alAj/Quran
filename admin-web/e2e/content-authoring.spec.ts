import { expect, test, type Route } from "@playwright/test";

const admin = {
  userId: "00000000-0000-4000-8000-000000000001",
  roles: ["ADMIN"],
  permissions: [
    "admin.content-access",
    "admin.role-management",
    "admin.audit-read",
  ],
};

test("US-051-AC1 US-051-AC2 Playwright builds, orders, reloads and edits a lesson draft", async ({
  page,
}) => {
  const items: Array<Record<string, unknown>> = [];
  let nextId = 1;
  let loggedIn = false;
  await page.route("http://localhost:3000/api/v1/**", async (route: Route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const reply = async (status: number, body: unknown) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (path.endsWith("/auth/web/csrf"))
      return reply(200, { csrfToken: "csrf" });
    if (path.endsWith("/auth/web/refresh"))
      return loggedIn
        ? reply(200, {
            accessToken: "token",
            accessExpiresAt: new Date(Date.now() + 60_000).toISOString(),
            csrfToken: "csrf",
          })
        : reply(401, { code: "UNAUTHORIZED" });
    if (path.endsWith("/auth/web/login")) {
      loggedIn = true;
      return reply(201, {
        accessToken: "token",
        accessExpiresAt: new Date(Date.now() + 60_000).toISOString(),
        csrfToken: "csrf",
      });
    }
    if (path.endsWith("/admin/session")) return reply(200, admin);
    if (path.endsWith("/admin/verses")) return reply(200, []);
    if (path.endsWith("/admin/audio")) return reply(200, []);
    if (path.endsWith("/admin/items/reorder")) {
      const body = route.request().postDataJSON() as {
        items: Array<{ id: string; position: number }>;
      };
      for (const update of body.items) {
        const item = items.find((candidate) => candidate.id === update.id);
        if (item) item.position = update.position;
      }
      return reply(201, items);
    }
    if (path.endsWith("/admin/items") && route.request().method() === "GET") {
      const type = url.searchParams.get("type");
      return reply(
        200,
        items.filter((item) => item.type === type),
      );
    }
    if (path.endsWith("/admin/items") && route.request().method() === "POST") {
      const body = route.request().postDataJSON() as {
        type: string;
        parentId?: string;
        position: number;
        payload: Record<string, unknown>;
      };
      const id = `00000000-0000-4000-8000-${String(nextId++).padStart(12, "0")}`;
      const item = {
        id,
        type: body.type,
        parentId: body.parentId ?? null,
        position: body.position,
        hiddenAt: null,
        versions: [
          {
            id: `version-${id}`,
            number: 1,
            state: "DRAFT",
            lockVersion: 1,
            payload: body.payload,
          },
        ],
      };
      items.push(item);
      return reply(201, item);
    }
    if (
      path.includes("/admin/versions/") &&
      route.request().method() === "PATCH"
    ) {
      const body = route.request().postDataJSON() as {
        payload: Record<string, unknown>;
      };
      const versionId = path.split("/").at(-1);
      for (const item of items) {
        const version = (item.versions as Array<Record<string, unknown>>)[0];
        if (version.id === versionId)
          Object.assign(version, { lockVersion: 2, payload: body.payload });
      }
      return reply(200, {
        id: versionId,
        number: 1,
        state: "DRAFT",
        lockVersion: 2,
        payload: body.payload,
      });
    }
    return reply(404, { code: "NOT_FOUND" });
  });

  await page.goto("/");
  await page.locator('input[type="email"]').fill("admin@example.test");
  await page.locator('input[type="password"]').fill("AdminTest123!");
  await page.locator(".auth-form button[type=submit]").click();

  await page.getByLabel("اسم المسودة").fill("Stage Alpha");
  await page.getByRole("button", { name: "إنشاء مسودة" }).click();
  await expect(
    page.locator(".item-select", { hasText: "Stage Alpha" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "الموضوعات" }).click();
  await page.getByLabel("العنصر الأب").selectOption({ label: "Stage Alpha" });
  await page.getByLabel("اسم المسودة").fill("Topic Alpha");
  await page.getByRole("button", { name: "إنشاء مسودة" }).click();
  await page.getByRole("button", { name: "الدروس" }).click();
  await page.getByLabel("العنصر الأب").selectOption({ label: "Topic Alpha" });
  await page.getByLabel("اسم المسودة").fill("Lesson Alpha");
  await page.getByRole("button", { name: "إنشاء مسودة" }).click();
  await expect(
    page.locator(".item-select", { hasText: "Lesson Alpha" }),
  ).toBeVisible();

  const editor = page.getByRole("textbox", { name: "بيانات النسخة JSON" });
  await expect(editor).toHaveValue(/Lesson Alpha/);
  await editor.fill(
    JSON.stringify(
      {
        titleAr: "Lesson Alpha",
        objectives: ["Read explanation"],
        blocks: [
          { id: "intro", type: "EXPLANATION", textAr: "Synthetic explanation" },
        ],
        examples: [],
        resources: [],
      },
      null,
      2,
    ),
  );
  await page.getByRole("button", { name: "حفظ التعديلات" }).click();
  await expect(page.getByRole("status")).toContainText("حُفظت تعديلات المسودة");
  await page.reload();
  await page.getByLabel("اسم المسودة").fill("Stage Beta");
  await page.getByRole("button", { name: "إنشاء مسودة" }).click();
  await page.getByRole("button", { name: "تحريك Stage Beta للأعلى" }).click();
  await page.reload();
  await expect(
    page.locator(".item-select", { hasText: "Stage Beta" }),
  ).toBeVisible();
  expect(
    items
      .filter((item) => item.type === "STAGE")
      .sort((left, right) => Number(left.position) - Number(right.position))
      .map((item) => item.position),
  ).toEqual([0, 1]);
  await page.getByRole("button", { name: "الدروس" }).click();
  await page.getByLabel("العنصر الأب").selectOption({ label: "Topic Alpha" });
  await expect(
    page.locator(".item-select", { hasText: "Lesson Alpha" }),
  ).toBeVisible();
  await page.locator(".item-select", { hasText: "Lesson Alpha" }).click();
  await expect(
    page.getByRole("textbox", { name: "بيانات النسخة JSON" }),
  ).toHaveValue(/Synthetic explanation/);
});
