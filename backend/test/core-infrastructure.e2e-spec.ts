import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { Controller, Get, INestApplication, UseGuards } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { AuditService } from "../src/audit/audit.service.js";
import { DatabaseService } from "../src/database/database.service.js";
import { AuthGuard } from "../src/auth/auth.guard.js";
import { SessionTokenService } from "../src/auth/session-token.service.js";
import { AuthModule } from "../src/auth/auth.module.js";
import { RateLimitGuard } from "../src/security/rate-limit.guard.js";
import { RoleAssignmentService } from "../src/users/role-assignment.service.js";
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from "../src/storage/storage.port.js";
import { LocalSmtpMailerAdapter } from "../src/mailer/local-smtp-mailer.adapter.js";
import {
  requirePermission,
  ROUTE_ACTION,
} from "../src/auth/route-permissions.js";

@Controller("__test/admin-protected")
@UseGuards(AuthGuard)
class TestOnlyAdminController {
  @Get()
  @requirePermission(ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT)
  access(): { allowed: true } {
    return { allowed: true };
  }
}

describe("Prompt 05 PostgreSQL and local adapter integration", () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let database: DatabaseService;
  let audit: AuditService;
  let tokens: SessionTokenService;
  let roles: RoleAssignmentService;
  let storage: StorageAdapter;
  let adminId: string;
  let learnerId: string;
  const userIds: string[] = [];

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL ??=
      "postgresql://qrl:qrl-local-only@localhost:5432/qrl?schema=public";
    process.env.MAILPIT_SMTP_HOST = "127.0.0.1";
    process.env.MAILPIT_SMTP_PORT = "1025";
    process.env.MAIL_FROM = "no-reply@example.com";
    moduleRef = await Test.createTestingModule({
      imports: [AppModule, AuthModule],
      controllers: [TestOnlyAdminController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    await app.init();
    database = app.get(DatabaseService);
    audit = app.get(AuditService);
    tokens = app.get(SessionTokenService);
    roles = app.get(RoleAssignmentService);
    storage = app.get<StorageAdapter>(STORAGE_ADAPTER);

    const admin = await database.client.user.create({
      data: {
        email: `p05-admin-${randomUUID()}@qrl.test`,
        passwordHash: "test-hash-not-used",
        roles: { create: { role: "ADMIN" } },
      },
    });
    adminId = admin.id;
    userIds.push(admin.id);
    const learner = await database.client.user.create({
      data: {
        email: `p05-learner-${randomUUID()}@qrl.test`,
        passwordHash: "test-hash-not-used",
      },
    });
    learnerId = learner.id;
    userIds.push(learner.id);
    await roles.assign({
      actorId: adminId,
      userId: learnerId,
      role: "LEARNER",
      operation: "assign",
    });
  });

  afterAll(async () => {
    if (database) {
      await database.client.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await app?.close();
  });

  it("enforces one role per account and protects a test-only admin route", async () => {
    await expect(
      roles.assign({
        actorId: adminId,
        userId: learnerId,
        role: "ADMIN",
        operation: "assign",
      }),
    ).rejects.toThrow("An account may hold only one role: ADMIN or LEARNER.");
    const adminSession = await tokens.createSession(adminId);
    const learnerSession = await tokens.createSession(learnerId);
    await request(app.getHttpServer())
      .get("/api/v1/__test/admin-protected")
      .set("authorization", `Bearer ${adminSession.accessToken}`)
      .expect(200, { allowed: true });
    await request(app.getHttpServer())
      .get("/api/v1/__test/admin-protected")
      .set("authorization", `Bearer ${learnerSession.accessToken}`)
      .expect(403);
  });

  it("rotates refresh tokens and revokes the family on reuse", async () => {
    const initial = await tokens.createSession(learnerId);
    const rotated = await tokens.rotate(initial.refreshToken);
    await expect(tokens.rotate(initial.refreshToken)).rejects.toThrow();
    await expect(
      tokens.authenticateAccessToken(rotated.accessToken),
    ).rejects.toThrow();
  });

  it("keeps audit rows append-only for the application database role", async () => {
    const action = `p05.audit.${randomUUID()}`;
    await audit.record({ action, entityType: "test", data: { test: true } });
    const row = await database.client.auditLog.findFirstOrThrow({
      where: { action },
    });
    await expect(
      database.client.auditLog.update({
        where: { id: row.id },
        data: { action: `${action}.changed` },
      }),
    ).rejects.toThrow();
    await expect(
      database.client.auditLog.delete({ where: { id: row.id } }),
    ).rejects.toThrow();
    expect(
      await database.client.auditLog.findUnique({ where: { id: row.id } }),
    ).not.toBeNull();
  });

  it("round-trips through the backend AWS SDK S3 adapter and signs a readable URL", async () => {
    const key = `prompt05/${randomUUID()}.txt`;
    const body = new TextEncoder().encode(
      "synthetic storage integration marker",
    );
    try {
      await storage.put({ key, body, contentType: "text/plain" });
      expect(Array.from(await storage.get(key))).toEqual(Array.from(body));
      const url = await storage.createSignedReadUrl(key, 60);
      const response = await fetch(url);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(
        "synthetic storage integration marker",
      );
    } finally {
      await storage.remove(key);
    }
  });

  it("sends through the local SMTP adapter", async () => {
    const mailer = new LocalSmtpMailerAdapter(
      new ConfigService({
        MAILPIT_SMTP_HOST: "127.0.0.1",
        MAILPIT_SMTP_PORT: 1025,
        MAIL_FROM: "no-reply@example.com",
      }),
    );
    try {
      await mailer.send({
        to: `p05-${randomUUID()}@qrl.test`,
        subject: "Prompt 05 SMTP adapter integration",
        text: "Synthetic local integration message.",
      });
    } finally {
      await mailer.onModuleDestroy();
    }
  });

  it("enforces the database-backed rate limit", async () => {
    const guard = new RateLimitGuard(database, new Reflector(), {
      getOrThrow: (name: string) =>
        ({
          RATE_LIMIT_WINDOW_MS: 60_000,
          RATE_LIMIT_MAX_REQUESTS: 1,
          AUTH_REFRESH_TOKEN_PEPPER:
            "test-only-refresh-pepper-32-bytes-minimum",
        })[name],
    } as ConfigService);
    const first = await guard.canActivate(rateContext("p05-rate-limit"));
    expect(first).toBe(true);
    await expect(
      guard.canActivate(rateContext("p05-rate-limit")),
    ).rejects.toThrow("Request rate limit exceeded.");
  });
});

function rateContext(route: string) {
  const handler = () => undefined;
  return {
    getHandler: () => handler,
    getClass: () => TestOnlyAdminController,
    switchToHttp: () => ({
      getRequest: () => ({
        ip: "192.0.2.44",
        path: `/${route}`,
        method: "GET",
        socket: { remoteAddress: "192.0.2.44" },
      }),
    }),
  } as never;
}
