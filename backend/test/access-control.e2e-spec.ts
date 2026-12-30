import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { HttpExceptionFilter } from "../src/common/http-exception.filter.js";
import { DatabaseService } from "../src/database/database.service.js";
import { SessionTokenService } from "../src/auth/session-token.service.js";
import { RoleAssignmentService } from "../src/users/role-assignment.service.js";
import {
  APPLICATION_ROLES,
  roleAllowsAction,
  ROUTE_ACTIONS,
  type ApplicationRole,
  type RouteAction,
} from "../src/auth/access-policy.js";

let nextPosition = 300_000 + Math.floor(Math.random() * 100_000);
function uniquePosition(): number {
  nextPosition += 1;
  return nextPosition;
}

describe("EP-23 ADMIN and LEARNER access controls", () => {
  let app: INestApplication;
  let database: DatabaseService;
  let roles: RoleAssignmentService;
  let tokens: SessionTokenService;
  let adminId: string;
  let learnerId: string;
  let adminToken: string;
  let learnerToken: string;
  let searchPrefix: string;
  let targetId: string;
  const userIds: string[] = [];
  const itemIds: string[] = [];

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    database = app.get(DatabaseService);
    roles = app.get(RoleAssignmentService);
    tokens = app.get(SessionTokenService);

    const admin = await database.client.user.create({
      data: {
        email: `ep23-admin-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        roles: { create: { role: "ADMIN" } },
        profile: { create: { displayName: "Synthetic EP23 Admin" } },
      },
    });
    adminId = admin.id;
    userIds.push(admin.id);
    const learner = await database.client.user.create({
      data: {
        email: `ep23-learner-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        roles: { create: { role: "LEARNER" } },
        profile: { create: { displayName: "Synthetic EP23 Learner" } },
      },
    });
    learnerId = learner.id;
    userIds.push(learner.id);
    adminToken = (await tokens.createSession(admin.id)).accessToken;
    learnerToken = (await tokens.createSession(learner.id)).accessToken;

    searchPrefix = `ep23-search-${randomUUID()}`;
    for (const suffix of ["a", "b"]) {
      const user = await database.client.user.create({
        data: {
          email: `${searchPrefix}-${suffix}@qrl.test`,
          passwordHash: "test-only",
          emailVerifiedAt: new Date(),
          profile: {
            create: { displayName: `Synthetic Search ${suffix.toUpperCase()}` },
          },
        },
      });
      userIds.push(user.id);
    }
    const target = await database.client.user.create({
      data: {
        email: `ep23-target-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        profile: { create: { displayName: "Synthetic EP23 Target" } },
      },
    });
    targetId = target.id;
    userIds.push(target.id);
  });

  afterAll(async () => {
    for (const id of [...itemIds].reverse()) {
      await database?.client.contentItem.deleteMany({ where: { id } });
    }
    if (userIds.length) {
      await database.client.session.deleteMany({
        where: { userId: { in: userIds } },
      });
      await database.client.userRole.deleteMany({
        where: { userId: { in: userIds } },
      });
      await database.client.userProfile.deleteMany({
        where: { userId: { in: userIds } },
      });
      await database.client.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await app?.close();
  });

  it("US-063-AC1 US-063-AC2 applies the generated D-17 matrix to every protected endpoint", async () => {
    expect(APPLICATION_ROLES).toEqual(["ADMIN", "LEARNER"]);
    const routes = enumerateProtectedRoutes(app);
    expect(routes.length).toBeGreaterThanOrEqual(15);
    const roleTokens: Record<ApplicationRole, string> = {
      ADMIN: adminToken,
      LEARNER: learnerToken,
    };

    for (const route of routes) {
      const action = actionForRoute(route.path);
      for (const role of APPLICATION_ROLES) {
        const response = await sendRoute(
          request(app.getHttpServer()),
          route,
          roleTokens[role],
        );
        if (roleAllowsAction(role, action)) {
          expect(
            [401, 403],
            `${role} should reach ${route.method} ${route.path}`,
          ).not.toContain(response.status);
        } else {
          expect(
            response.status,
            `${role} must be denied ${route.method} ${route.path}`,
          ).toBe(403);
        }
      }
    }
  });

  it("US-063-AC1 US-063-AC2 denies learners unpublished content and other learner data", async () => {
    const http = request(app.getHttpServer());
    const item = await http
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        type: "STAGE",
        position: uniquePosition(),
        payload: { titleAr: "Synthetic unpublished EP23 stage" },
      })
      .expect(201);
    itemIds.push(item.body.id as string);
    const versionId = item.body.versions[0].id as string;

    for (const path of [
      "/api/v1/admin/items",
      `/api/v1/admin/items/${item.body.id}`,
      `/api/v1/admin/versions/${versionId}`,
      "/api/v1/admin/review-queue",
    ]) {
      await http
        .get(path)
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(403);
    }
    await http
      .patch(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .send({ lockVersion: 1, payload: { titleAr: "Learner edit" } })
      .expect(403);

    const ownProfile = await http
      .get("/api/v1/me/profile")
      .query({ userId: adminId })
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(ownProfile.body.email).toContain("ep23-learner-");
    expect(ownProfile.body.email).not.toContain("ep23-admin-");
    await http
      .patch("/api/v1/me/profile")
      .set("authorization", `Bearer ${learnerToken}`)
      .send({ userId: adminId, displayName: "Not allowed" })
      .expect(400);
  });

  it("US-063-AC2 blocks self-escalation and logs denied attempts without sensitive data", async () => {
    const http = request(app.getHttpServer());
    const denied = await http
      .put(`/api/v1/admin/users/${learnerId}/roles`)
      .set("authorization", `Bearer ${learnerToken}`)
      .send({ role: "ADMIN" })
      .expect(403);
    expect(denied.body.code).toBe("FORBIDDEN");

    const stored = await database.client.user.findUniqueOrThrow({
      where: { id: learnerId },
      include: { roles: true },
    });
    expect(stored.roles.map((entry) => entry.role)).toEqual(["LEARNER"]);

    const audit = await database.client.auditLog.findFirstOrThrow({
      where: {
        actorId: learnerId,
        action: "authorization.denied",
        entityId: ROUTE_ACTIONS.ADMIN_ROLE_MANAGEMENT,
      },
      orderBy: { at: "desc" },
    });
    expect(audit.entityType).toBe("route_action");
    expect(audit.data).toEqual({
      routeAction: ROUTE_ACTIONS.ADMIN_ROLE_MANAGEMENT,
      requiredRoles: ["ADMIN"],
      roles: ["LEARNER"],
    });
    const serialized = JSON.stringify(audit.data);
    expect(serialized).not.toContain(learnerToken);
    expect(serialized).not.toContain("Bearer");
    expect(serialized).not.toContain("ep23-learner-");
  });

  it("US-063-AC1 finds accounts, manages only the two roles and audits changes", async () => {
    const http = request(app.getHttpServer());
    const firstPage = await http
      .get("/api/v1/admin/users")
      .query({ q: searchPrefix, limit: 1 })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(firstPage.body.items).toHaveLength(1);
    expect(firstPage.body.nextCursor).toEqual(expect.any(String));
    const secondPage = await http
      .get("/api/v1/admin/users")
      .query({
        q: searchPrefix,
        limit: 1,
        cursor: firstPage.body.nextCursor,
      })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(secondPage.body.items).toHaveLength(1);
    expect(secondPage.body.items[0].id).not.toBe(firstPage.body.items[0].id);
    expect(secondPage.body.items[0].email).toContain(searchPrefix);
    expect(secondPage.body.items[0].passwordHash).toBeUndefined();

    const found = await http
      .get("/api/v1/admin/users")
      .query({ q: "Synthetic EP23 Target" })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(
      found.body.items.some((item: { id: string }) => item.id === targetId),
    ).toBe(true);

    const grantedAdmin = await http
      .put(`/api/v1/admin/users/${targetId}/roles`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ role: "ADMIN" })
      .expect(200);
    expect(grantedAdmin.body.role).toBe("ADMIN");
    expect(grantedAdmin.body.email).toContain("ep23-target-");

    const changedToLearner = await http
      .put(`/api/v1/admin/users/${targetId}/roles`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ role: "LEARNER" })
      .expect(200);
    expect(changedToLearner.body.role).toBe("LEARNER");

    await http
      .delete(`/api/v1/admin/users/${targetId}/roles/LEARNER`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(204);
    const removed = await http
      .get(`/api/v1/admin/users/${targetId}`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(removed.body.role).toBeNull();

    const audit = await database.client.auditLog.findMany({
      where: { entityId: targetId, entityType: "user_role", actorId: adminId },
      orderBy: { at: "asc" },
    });
    expect(audit.map((entry) => entry.action)).toEqual([
      "role.assign",
      "role.remove",
      "role.assign",
      "role.remove",
    ]);

    const disabled = await http
      .patch(`/api/v1/admin/users/${targetId}/status`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ status: "DISABLED" })
      .expect(200);
    expect(disabled.body.status).toBe("DISABLED");
    const enabled = await http
      .patch(`/api/v1/admin/users/${targetId}/status`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ status: "ACTIVE" })
      .expect(200);
    expect(enabled.body.status).toBe("ACTIVE");
    const statusAudit = await database.client.auditLog.findMany({
      where: { entityId: targetId, entityType: "user", actorId: adminId },
      orderBy: { at: "asc" },
    });
    expect(statusAudit.map((entry) => entry.action)).toEqual([
      "user.disable",
      "user.enable",
    ]);

    const auditList = await http
      .get("/api/v1/admin/audit")
      .query({ action: "role.", entityType: "user_role", limit: 100 })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(
      auditList.body.items.some(
        (entry: { entityId: string; action: string }) =>
          entry.entityId === targetId && entry.action === "role.assign",
      ),
    ).toBe(true);
    expect(auditList.body.items.length).toBeLessThanOrEqual(100);
  });

  it("US-063-AC3 applies role removal and account deactivation on the next request", async () => {
    const http = request(app.getHttpServer());
    const revokedUser = await database.client.user.create({
      data: {
        email: `ep23-revoked-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        roles: { create: { role: "LEARNER" } },
      },
    });
    userIds.push(revokedUser.id);
    const revokedToken = (await tokens.createSession(revokedUser.id))
      .accessToken;
    await http
      .get("/api/v1/me/profile")
      .set("authorization", `Bearer ${revokedToken}`)
      .expect(200);

    await http
      .delete(`/api/v1/admin/users/${revokedUser.id}/roles/LEARNER`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(204);
    await http
      .get("/api/v1/me/profile")
      .set("authorization", `Bearer ${revokedToken}`)
      .expect(403);
    await http
      .get("/api/v1/admin/session")
      .set("authorization", `Bearer ${revokedToken}`)
      .expect(403);

    const secondAdmin = await database.client.user.create({
      data: {
        email: `ep23-second-admin-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        roles: { create: { role: "ADMIN" } },
      },
    });
    userIds.push(secondAdmin.id);
    const secondAdminToken = (await tokens.createSession(secondAdmin.id))
      .accessToken;
    await http
      .get("/api/v1/admin/session")
      .set("authorization", `Bearer ${secondAdminToken}`)
      .expect(200);
    await http
      .delete(`/api/v1/admin/users/${secondAdmin.id}/roles/ADMIN`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(204);
    await http
      .get("/api/v1/admin/session")
      .set("authorization", `Bearer ${secondAdminToken}`)
      .expect(403);

    const disabledUser = await database.client.user.create({
      data: {
        email: `ep23-disabled-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        roles: { create: { role: "LEARNER" } },
      },
    });
    userIds.push(disabledUser.id);
    const disabledToken = (await tokens.createSession(disabledUser.id))
      .accessToken;
    await http
      .patch(`/api/v1/admin/users/${disabledUser.id}/status`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ status: "DISABLED" })
      .expect(200);
    await http
      .get("/api/v1/me/profile")
      .set("authorization", `Bearer ${disabledToken}`)
      .expect(401);
  });

  it("US-063-AC1 validates every management input and rejects unauthorized calls", async () => {
    const http = request(app.getHttpServer());
    const randomId = randomUUID();
    for (const requestCall of [
      () =>
        http
          .get("/api/v1/admin/users")
          .set("authorization", `Bearer ${learnerToken}`),
      () =>
        http
          .get("/api/v1/admin/audit")
          .set("authorization", `Bearer ${learnerToken}`),
      () =>
        http
          .put(`/api/v1/admin/users/${randomId}/roles`)
          .set("authorization", `Bearer ${learnerToken}`)
          .send({ role: "ADMIN" }),
      () =>
        http
          .delete(`/api/v1/admin/users/${randomId}/roles/LEARNER`)
          .set("authorization", `Bearer ${learnerToken}`),
      () =>
        http
          .patch(`/api/v1/admin/users/${randomId}/status`)
          .set("authorization", `Bearer ${learnerToken}`)
          .send({ status: "DISABLED" }),
    ]) {
      await requestCall().expect(403);
    }
    for (const requestCall of [
      () => http.get("/api/v1/admin/users"),
      () => http.get("/api/v1/admin/audit"),
      () =>
        http
          .put(`/api/v1/admin/users/${randomId}/roles`)
          .send({ role: "ADMIN" }),
      () => http.delete(`/api/v1/admin/users/${randomId}/roles/LEARNER`),
      () =>
        http
          .patch(`/api/v1/admin/users/${randomId}/status`)
          .send({ status: "DISABLED" }),
    ]) {
      await requestCall().expect(401);
    }

    await http
      .get("/api/v1/admin/users")
      .query({ limit: 0 })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .get("/api/v1/admin/users")
      .query({ limit: 101 })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .get("/api/v1/admin/users")
      .query({ cursor: randomId })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .get("/api/v1/admin/users/not-a-uuid")
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .get(`/api/v1/admin/users/${randomId}`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(404);
    await http
      .put(`/api/v1/admin/users/${randomId}/roles`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ role: "ADMIN" })
      .expect(404);
    await http
      .put(`/api/v1/admin/users/${targetId}/roles`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ role: "OWNER" })
      .expect(400);
    await http
      .put(`/api/v1/admin/users/${targetId}/roles`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ role: "ADMIN", extra: true })
      .expect(400);
    await http
      .delete(`/api/v1/admin/users/${targetId}/roles/OWNER`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .patch(`/api/v1/admin/users/${targetId}/status`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({ status: "BANNED" })
      .expect(400);
    await http
      .get("/api/v1/admin/audit")
      .query({ limit: 0 })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .get("/api/v1/admin/audit")
      .query({ cursor: randomId })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .get("/api/v1/admin/audit")
      .query({ actorId: "not-a-uuid" })
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
  });

  it("US-063-AC1 prevents removal, demotion or deactivation of the last active ADMIN", async () => {
    const http = request(app.getHttpServer());
    const otherActiveAdmins = await database.client.user.findMany({
      where: {
        id: { not: adminId },
        status: "ACTIVE",
        roles: { some: { role: "ADMIN" } },
      },
      select: { id: true },
    });
    const otherIds = otherActiveAdmins.map((entry) => entry.id);
    try {
      if (otherIds.length) {
        await database.client.user.updateMany({
          where: { id: { in: otherIds } },
          data: { status: "DISABLED" },
        });
      }

      await http
        .delete(`/api/v1/admin/users/${adminId}/roles/ADMIN`)
        .set("authorization", `Bearer ${adminToken}`)
        .expect(409);
      await http
        .put(`/api/v1/admin/users/${adminId}/roles`)
        .set("authorization", `Bearer ${adminToken}`)
        .send({ role: "LEARNER" })
        .expect(409);
      await http
        .patch(`/api/v1/admin/users/${adminId}/status`)
        .set("authorization", `Bearer ${adminToken}`)
        .send({ status: "DISABLED" })
        .expect(409);
      await expect(
        roles.assign({
          actorId: adminId,
          userId: adminId,
          role: "ADMIN",
          operation: "remove",
        }),
      ).rejects.toThrow("The last active ADMIN cannot be removed.");

      const stillAdmin = await database.client.user.findUniqueOrThrow({
        where: { id: adminId },
        include: { roles: true },
      });
      expect(stillAdmin.status).toBe("ACTIVE");
      expect(stillAdmin.roles.map((entry) => entry.role)).toEqual(["ADMIN"]);
    } finally {
      if (otherIds.length) {
        await database.client.user.updateMany({
          where: { id: { in: otherIds } },
          data: { status: "ACTIVE" },
        });
      }
    }
  });
});

type EnumeratedRoute = { method: string; path: string };

function actionForRoute(path: string): RouteAction {
  if (path.startsWith("/api/v1/me")) return ROUTE_ACTIONS.LEARNER_ME_ACCESS;
  if (path.startsWith("/api/v1/catalog")) {
    return ROUTE_ACTIONS.LEARNER_CATALOG_ACCESS;
  }
  if (path.includes("/admin/users")) {
    return ROUTE_ACTIONS.ADMIN_ROLE_MANAGEMENT;
  }
  if (path.includes("/admin/audit")) return ROUTE_ACTIONS.ADMIN_AUDIT_READ;
  return ROUTE_ACTIONS.ADMIN_CONTENT_ACCESS;
}

function concretePath(path: string): string {
  return path
    .replace(/:role\b/g, "LEARNER")
    .replace(/:[^/]+/g, () => randomUUID());
}

async function sendRoute(
  http: ReturnType<typeof request>,
  route: EnumeratedRoute,
  accessToken: string,
) {
  const method = route.method.toLowerCase();
  const supported = ["get", "post", "put", "patch", "delete"] as const;
  if (!supported.includes(method as (typeof supported)[number])) {
    throw new Error(`Unsupported protected route method: ${method}`);
  }
  return http[method as (typeof supported)[number]](
    concretePath(route.path),
  ).set("Authorization", `Bearer ${accessToken}`);
}

function enumerateProtectedRoutes(
  application: INestApplication,
): EnumeratedRoute[] {
  type ExpressLayer = {
    route?: { path?: string; methods?: Record<string, boolean> };
  };
  const expressApp = application.getHttpAdapter().getInstance() as {
    router?: { stack?: ExpressLayer[] };
  };
  return (expressApp.router?.stack ?? []).flatMap((layer) => {
    const route = layer.route;
    if (!route || typeof route.path !== "string") return [];
    const routePath = route.path;
    if (
      !routePath.startsWith("/api/v1/admin") &&
      !routePath.startsWith("/api/v1/me") &&
      !routePath.startsWith("/api/v1/catalog")
    ) {
      return [];
    }
    return Object.entries(route.methods ?? {})
      .filter(([, enabled]) => enabled)
      .map(([method]) => ({ method: method.toUpperCase(), path: routePath }));
  });
}
