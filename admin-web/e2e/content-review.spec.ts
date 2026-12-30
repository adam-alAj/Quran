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

test("US-054-AC1 US-054-AC2 US-054-AC3 Playwright reviews, rejects and approves submitted content", async ({
  page,
}) => {
  let loggedIn = false;
  let state = "UNDER_REVIEW";
  const versionId = "00000000-0000-4000-8000-000000000009";
  const reviewRecords: Array<Record<string, unknown>> = [
    {
      id: "record-1",
      decision: "SUBMITTED",
      comment: null,
      contentHash: "a".repeat(64),
      at: "2026-12-30T10:00:00.000Z",
      actor: { id: admin.userId, email: "admin@example.test" },
    },
  ];
  const detail = () => ({
    version: {
      id: versionId,
      itemId: "00000000-0000-4000-8000-000000000010",
      number: 1,
      state,
      lockVersion: 2,
      payload: {
        titleAr: "Synthetic review lesson",
        objectives: ["Read the synthetic explanation"],
        blocks: [
          {
            id: "b1",
            type: "EXPLANATION",
            textAr: "Synthetic explanation for review",
          },
        ],
        examples: [
          {
            id: "e1",
            verseIds: ["verse-1"],
            verseHashes: ["b".repeat(64)],
            annotations: [
              {
                id: "a1",
                verseId: "verse-1",
                startCp: 0,
                endCp: 2,
                ruleId: "rule-1",
                explanationAr: "Synthetic annotation explanation",
              },
            ],
          },
        ],
        resources: [
          {
            id: "r1",
            labelAr: "Synthetic reference",
            url: "https://example.com/reference",
            rightsStatus: "test fixture",
          },
        ],
      },
      contentHash: "a".repeat(64),
      authorId: admin.userId,
      createdAt: "2026-12-30T09:00:00.000Z",
      updatedAt: "2026-12-30T10:00:00.000Z",
    },
    item: {
      id: "00000000-0000-4000-8000-000000000010",
      type: "LESSON",
      parentId: null,
      position: 0,
      publishedVersionId: "00000000-0000-4000-8000-000000000011",
      hiddenAt: null,
    },
    author: { id: admin.userId, email: "admin@example.test" },
    completeness: {
      itemId: "00000000-0000-4000-8000-000000000010",
      versionId,
      complete: true,
      missingFields: [],
    },
    references: {
      verses: [
        {
          id: "verse-1",
          sourceId: "source-1",
          surahNo: 1,
          surahNameAr: "سورة تجريبية",
          ayahNo: 1,
          text: "بَت",
          textSha256: "b".repeat(64),
        },
      ],
      rules: [{ id: "rule-1", nameAr: "Synthetic rule" }],
      audio: [
        {
          id: "audio-1",
          reciterId: "reciter-1",
          bytes: 1024,
          durationMs: 1000,
          mime: "audio/mp4",
          sha256: "c".repeat(64),
          source: "Synthetic E2E fixture",
          rightsRef: "test-only rights placeholder",
          provenanceType: "HUMAN_RECORDING",
          signedUrl: "https://example.test/signed-audio",
        },
      ],
    },
    publishedVersion: {
      id: "00000000-0000-4000-8000-000000000011",
      number: 0,
      payload: { titleAr: "Synthetic review lesson" },
      contentHash: "d".repeat(64),
      updatedAt: "2026-12-30T08:00:00.000Z",
    },
    changes: [
      {
        path: "titleAr",
        kind: "changed",
        before: "Synthetic old lesson",
        after: "Synthetic review lesson",
      },
    ],
    reviewRecords,
  });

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
    if (path.endsWith("/admin/review-queue") && method === "GET") {
      return reply(
        200,
        state === "UNDER_REVIEW"
          ? [
              {
                id: versionId,
                itemId: "00000000-0000-4000-8000-000000000010",
                number: 1,
                state,
                lockVersion: 2,
                contentHash: "a".repeat(64),
                updatedAt: "2026-12-30T10:00:00.000Z",
                item: {
                  id: "00000000-0000-4000-8000-000000000010",
                  type: "LESSON",
                  parentId: null,
                  position: 0,
                  publishedVersionId: null,
                },
                author: { id: admin.userId, email: "admin@example.test" },
                reviewRecords,
              },
            ]
          : [],
      );
    }
    if (path.endsWith(`/admin/versions/${versionId}`) && method === "GET")
      return reply(200, detail());
    if (
      path.endsWith(`/admin/versions/${versionId}/reject`) &&
      method === "POST"
    ) {
      const body = route.request().postDataJSON() as { comment: string };
      state = "DRAFT";
      reviewRecords.push({
        id: "record-2",
        decision: "REJECTED",
        comment: body.comment,
        contentHash: "a".repeat(64),
        at: "2026-12-30T11:00:00.000Z",
        actor: { id: admin.userId, email: "admin@example.test" },
      });
      return reply(201, { id: versionId, state });
    }
    if (
      path.endsWith(`/admin/versions/${versionId}/approve`) &&
      method === "POST"
    ) {
      const body = route.request().postDataJSON() as { comment?: string };
      state = "APPROVED";
      reviewRecords.push({
        id: "record-3",
        decision: "APPROVED",
        comment: body.comment ?? null,
        contentHash: "a".repeat(64),
        at: "2026-12-30T12:00:00.000Z",
        actor: { id: admin.userId, email: "admin@example.test" },
      });
      return reply(201, { id: versionId, state });
    }
    return reply(404, { code: "NOT_FOUND" });
  });

  await page.goto("/");
  await page.locator('input[type="email"]').fill("admin@example.test");
  await page.locator('input[type="password"]').fill("AdminTest123!");
  await page.locator(".auth-form button[type=submit]").click();

  const review = page.getByRole("region", { name: "المراجعة والاعتماد" });
  await expect(
    review.getByRole("heading", { name: "قائمة المراجعة" }),
  ).toBeVisible();
  const queue = page.locator(".review-queue-item");
  await expect(queue).toHaveCount(1);
  await queue.first().click();

  await expect(
    page.getByText("Synthetic explanation for review"),
  ).toBeVisible();
  await expect(page.locator(".verse-text")).toHaveText("بَت");
  await expect(page.locator(".verse-text mark")).toHaveText("بَ");
  await expect(page.getByText("الحكم: Synthetic rule")).toBeVisible();
  await expect(page.getByText("Synthetic reference")).toBeVisible();
  await expect(page.locator("audio")).toHaveAttribute(
    "src",
    "https://example.test/signed-audio",
  );
  await expect(page.locator(".diff-table")).toContainText("titleAr");

  const comment = review.getByRole("textbox", { name: "ملاحظات القرار" });
  await review.getByRole("button", { name: "رفض" }).click();
  await expect(review.getByRole("alert")).toContainText("سبب الرفض");
  await comment.fill("Synthetic correction needed");
  await review.getByRole("button", { name: "رفض" }).click();
  await expect(review.getByRole("status")).toContainText("رُفضت النسخة");

  state = "UNDER_REVIEW";
  await review.getByRole("button", { name: "تحديث القائمة" }).click();
  await page.locator(".review-queue-item").first().click();
  await comment.fill("Synthetic approval comment");
  await review.getByRole("button", { name: "اعتماد" }).click();
  await expect(review.getByRole("status")).toContainText("اعتُمدت النسخة");
  expect(reviewRecords.map((record) => record.decision)).toEqual([
    "SUBMITTED",
    "REJECTED",
    "APPROVED",
  ]);
});
