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

type Role = "ADMIN" | "LEARNER";
type User = {
  id: string;
  email: string;
  displayName: string | null;
  status: "ACTIVE" | "DISABLED";
  role: Role | null;
  grantedAt: string | null;
  grantedById: string | null;
  createdAt: string;
  updatedAt: string;
};
type Audit = {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  data: Record<string, unknown>;
  at: string;
};

test("US-063-AC1 US-063-AC2 US-063-AC3 Playwright manages roles and views audit records", async ({
  page,
}) => {
  let loggedIn = false;
  let nextAuditId = 1;
  const adminUser: User = {
    id: admin.userId,
    email: "admin@example.test",
    displayName: "Synthetic Admin",
    status: "ACTIVE",
    role: "ADMIN",
    grantedAt: "2026-12-30T09:00:00.000Z",
    grantedById: null,
    createdAt: "2026-12-30T09:00:00.000Z",
    updatedAt: "2026-12-30T09:00:00.000Z",
  };
  const learnerUser: User = {
    id: "00000000-0000-4000-8000-000000000002",
    email: "learner@example.test",
    displayName: "Synthetic Learner",
    status: "ACTIVE",
    role: "LEARNER",
    grantedAt: "2026-12-30T09:00:00.000Z",
    grantedById: admin.userId,
    createdAt: "2026-12-30T09:00:00.000Z",
    updatedAt: "2026-12-30T09:00:00.000Z",
  };
  const pendingUser: User = {
    id: "00000000-0000-4000-8000-000000000003",
    email: "pending@example.test",
    displayName: "Synthetic Pending",
    status: "ACTIVE",
    role: null,
    grantedAt: null,
    grantedById: null,
    createdAt: "2026-12-30T09:00:00.000Z",
    updatedAt: "2026-12-30T09:00:00.000Z",
  };
  const users = [adminUser, learnerUser, pendingUser];
  const audit: Audit[] = [
    {
      id: "audit-0",
      actorId: admin.userId,
      action: "role.assign",
      entityType: "user_role",
      entityId: learnerUser.id,
      data: { role: "LEARNER" },
      at: "2026-12-30T09:00:00.000Z",
    },
  ];
  const addAudit = (
    action: string,
    entityType: string,
    entityId: string,
    data: Record<string, unknown>,
  ) => {
    audit.unshift({
      id: `audit-${nextAuditId++}`,
      actorId: admin.userId,
      action,
      entityType,
      entityId,
      data,
      at: "2026-12-30T12:00:00.000Z",
    });
  };

  await page.route("http://localhost:3000/api/v1/**", async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const reply = async (status: number, body?: unknown) => {
      await route.fulfill(
        status === 204
          ? { status }
          : {
              status,
              contentType: "application/json",
              body: JSON.stringify(body),
            },
      );
    };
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
    if (path.endsWith("/admin/review-queue") && method === "GET")
      return reply(200, []);
    if (path.endsWith("/admin/users") && method === "GET") {
      const q = (url.searchParams.get("q") ?? "").toLowerCase();
      const filtered = q
        ? users.filter(
            (user) =>
              user.email.toLowerCase().includes(q) ||
              (user.displayName ?? "").toLowerCase().includes(q),
          )
        : users;
      return reply(200, { items: filtered, nextCursor: null });
    }
    if (path.endsWith("/admin/audit") && method === "GET") {
      const action = (url.searchParams.get("action") ?? "").toLowerCase();
      const actorId = url.searchParams.get("actorId") ?? "";
      return reply(200, {
        items: audit.filter(
          (entry) =>
            entry.action.toLowerCase().includes(action) &&
            entry.actorId.includes(actorId),
        ),
        nextCursor: null,
      });
    }
    const roleMatch = path.match(/\/admin\/users\/([^/]+)\/roles$/);
    if (roleMatch && method === "PUT") {
      const user = users.find((entry) => entry.id === roleMatch[1]);
      if (!user) return reply(404, { code: "NOT_FOUND" });
      if (user.role === "ADMIN" && user.id === admin.userId) {
        return reply(409, { code: "CONFLICT" });
      }
      const body = request.postDataJSON() as { role: Role };
      const previous = user.role;
      user.role = body.role;
      user.grantedAt = "2026-12-30T12:00:00.000Z";
      if (previous && previous !== body.role) {
        addAudit("role.remove", "user_role", user.id, { role: previous });
      }
      addAudit("role.assign", "user_role", user.id, { role: body.role });
      return reply(200, user);
    }
    const removeRoleMatch = path.match(
      /\/admin\/users\/([^/]+)\/roles\/(ADMIN|LEARNER)$/,
    );
    if (removeRoleMatch && method === "DELETE") {
      const user = users.find((entry) => entry.id === removeRoleMatch[1]);
      if (!user) return reply(404, { code: "NOT_FOUND" });
      if (user.role === "ADMIN" && user.id === admin.userId) {
        return reply(409, { code: "CONFLICT" });
      }
      const role = removeRoleMatch[2] as Role;
      if (user.role === role) {
        user.role = null;
        user.grantedAt = null;
        addAudit("role.remove", "user_role", user.id, { role });
      }
      return reply(204);
    }
    const statusMatch = path.match(/\/admin\/users\/([^/]+)\/status$/);
    if (statusMatch && method === "PATCH") {
      const user = users.find((entry) => entry.id === statusMatch[1]);
      if (!user) return reply(404, { code: "NOT_FOUND" });
      const body = request.postDataJSON() as {
        status: "ACTIVE" | "DISABLED";
      };
      user.status = body.status;
      addAudit(
        body.status === "DISABLED" ? "user.disable" : "user.enable",
        "user",
        user.id,
        { status: body.status },
      );
      return reply(200, user);
    }
    return reply(404, { code: "NOT_FOUND" });
  });

  await page.goto("/");
  await page.getByLabel("البريد الإلكتروني").fill("admin@example.test");
  await page.getByLabel("كلمة المرور", { exact: true }).fill("AdminTest123!");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();

  const access = page.getByRole("region", { name: "المستخدمون والأدوار" });
  await expect(
    access.getByRole("heading", { name: "المستخدمون والأدوار" }),
  ).toBeVisible();
  await expect(access.getByText("learner@example.test")).toBeVisible();
  await expect(access.getByText("pending@example.test")).toBeVisible();

  const learnerRow = access.locator("tr", {
    hasText: "learner@example.test",
  });
  await learnerRow.getByRole("button", { name: "إلغاء الدور" }).click();
  await expect(learnerRow).toContainText("بلا دور");
  await expect(access.getByRole("status")).toContainText(
    "تم إلغاء دور LEARNER",
  );
  await expect(access.getByText("role.remove").first()).toBeVisible();

  await learnerRow.getByRole("button", { name: "تعيين ADMIN" }).click();
  await expect(learnerRow).toContainText("ADMIN");
  await learnerRow.getByRole("button", { name: "تعيين LEARNER" }).click();
  await expect(learnerRow).toContainText("LEARNER");

  await access.getByLabel("بحث بالبريد أو الاسم").fill("pending");
  await access.getByRole("button", { name: "تطبيق البحث" }).click();
  await expect(access.getByText("pending@example.test")).toBeVisible();
  await expect(
    access.locator("tr", { hasText: "learner@example.test" }),
  ).toHaveCount(0);

  const adminRow = access.locator("tr", { hasText: "admin@example.test" });
  await access.getByLabel("بحث بالبريد أو الاسم").fill("");
  await access.getByRole("button", { name: "تطبيق البحث" }).click();
  await expect(adminRow).toBeVisible();
  await adminRow.getByRole("button", { name: "إلغاء الدور" }).click();
  await expect(access.getByRole("alert")).toContainText(
    "لا يمكن تعديل آخر مسؤول نشط",
  );

  await access.getByLabel("الإجراء").fill("role.assign");
  await access.getByRole("button", { name: "تطبيق التصفية" }).click();
  await expect(access.getByText("role.assign").first()).toBeVisible();
  await expect(access.getByText("role.remove")).toHaveCount(0);
});
