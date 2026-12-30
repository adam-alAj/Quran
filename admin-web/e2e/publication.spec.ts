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

test("US-056-AC2 US-057-AC1 US-057-AC2 publishes only after server confirmation and shows failures", async ({
  page,
}) => {
  let loggedIn = false;
  let publishAttempts = 0;
  let published = false;
  const versionId = "00000000-0000-4000-8000-000000000109";
  const itemId = "00000000-0000-4000-8000-000000000110";
  const queueEntry = {
    id: versionId,
    itemId,
    number: 1,
    state: "APPROVED",
    lockVersion: 3,
    contentHash: "a".repeat(64),
    updatedAt: "2026-12-30T10:00:00.000Z",
    item: {
      id: itemId,
      type: "LESSON",
      parentId: "00000000-0000-4000-8000-000000000111",
      position: 0,
      publishedVersionId: null,
      hiddenAt: null,
    },
    author: { id: admin.userId, email: "admin@example.test" },
  };
  const detail = {
    version: {
      id: versionId,
      itemId,
      number: 1,
      state: published ? "PUBLISHED" : "APPROVED",
      lockVersion: published ? 4 : 3,
      payload: { titleAr: "Synthetic publish flow lesson" },
      contentHash: "a".repeat(64),
      authorId: admin.userId,
      createdAt: "2026-12-30T09:00:00.000Z",
      updatedAt: "2026-12-30T10:00:00.000Z",
    },
    item: queueEntry.item,
    author: { id: admin.userId, email: "admin@example.test" },
    completeness: { itemId, versionId, complete: true, missingFields: [] },
    references: { verses: [], rules: [], audio: [] },
    publishedVersion: null,
    changes: [],
    reviewRecords: [],
  };

  await page.route("http://localhost:3000/api/v1/**", async (route: Route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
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
    if (path.endsWith("/admin/items") && method === "GET")
      return reply(200, []);
    if (path.endsWith("/admin/verses")) return reply(200, []);
    if (path.endsWith("/admin/audio") && method === "GET")
      return reply(200, []);
    if (path.endsWith("/admin/review-queue")) return reply(200, []);
    if (path.endsWith("/admin/users"))
      return reply(200, { items: [], nextCursor: null });
    if (path.endsWith("/admin/audit"))
      return reply(200, { items: [], nextCursor: null });
    if (path.endsWith("/admin/publish-queue")) {
      return reply(200, published ? [] : [queueEntry]);
    }
    if (
      path.endsWith(`/admin/versions/${versionId}/publish`) &&
      method === "POST"
    ) {
      publishAttempts += 1;
      if (publishAttempts === 1) {
        return reply(422, {
          code: "PUBLISH_CHECKS_FAILED",
          message: "One or more publication checks failed.",
          fields: {
            failedChecks: [
              {
                check: "non-withdrawn-audio",
                message: "A referenced audio asset has been withdrawn.",
              },
            ],
          },
        });
      }
      published = true;
      return reply(201, {
        item: {
          ...queueEntry.item,
          publishedVersionId: versionId,
          visibilityRevision: 1,
        },
        version: {
          id: versionId,
          itemId,
          number: 1,
          state: "PUBLISHED",
          contentHash: "a".repeat(64),
          lockVersion: 4,
          updatedAt: "2026-12-30T10:05:00.000Z",
        },
        idempotent: false,
        reactivated: false,
      });
    }
    if (path.endsWith(`/admin/versions/${versionId}`) && method === "GET")
      return reply(200, detail);
    return reply(404, { code: "NOT_FOUND" });
  });

  await page.goto("/");
  await page.locator('input[type="email"]').fill("admin@example.test");
  await page.locator('input[type="password"]').fill("AdminTest123!");
  await page.locator(".auth-form button[type=submit]").click();

  const publish = page.getByRole("region", { name: "نشر المحتوى المعتمد" });
  await expect(publish.getByRole("heading", { name: "النشر" })).toBeVisible();
  const queue = publish.locator(".review-queue-item");
  await expect(queue).toHaveCount(1);
  await queue.first().click();
  await expect(
    publish.getByText("Synthetic publish flow lesson"),
  ).toBeVisible();

  // First attempt fails: no published state is shown.
  await publish.getByRole("button", { name: "نشر النسخة" }).click();
  await expect(publish.getByRole("alert")).toContainText("فشل فحص النشر");
  await expect(publish.getByRole("status")).toHaveCount(0);

  // Retry is confirmed by the server: now the published state appears.
  await publish.getByRole("button", { name: "نشر النسخة" }).click();
  await expect(publish.getByRole("status")).toContainText("نُشرت النسخة 1");
  await expect(queue).toHaveCount(0);
  expect(publishAttempts).toBe(2);
});
