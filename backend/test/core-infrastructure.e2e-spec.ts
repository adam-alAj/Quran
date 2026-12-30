import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  Controller,
  Get,
  INestApplication,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { AuditService } from "../src/audit/audit.service.js";
import { DatabaseService } from "../src/database/database.service.js";
import { AuthGuard } from "../src/auth/auth.guard.js";
import { SessionTokenService } from "../src/auth/session-token.service.js";
import { PasswordHashService } from "../src/auth/password-hash.service.js";
import { AuthModule } from "../src/auth/auth.module.js";
import { AuditModule } from "../src/audit/audit.module.js";
import { RateLimitGuard } from "../src/security/rate-limit.guard.js";
import { RoleAssignmentService } from "../src/users/role-assignment.service.js";
import {
  LEARNING_PREFERENCE_DEFINITIONS,
  type PreferenceDefinition,
} from "../src/users/preference-registry.js";
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from "../src/storage/storage.port.js";
import { LocalSmtpMailerAdapter } from "../src/mailer/local-smtp-mailer.adapter.js";
import { MAILER, type OutgoingMail } from "../src/mailer/mailer.port.js";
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

@Controller("admin/__test/undeclared")
class TestOnlyUndeclaredAdminController {
  @Get()
  access(): { shouldNotBeReachable: true } {
    return { shouldNotBeReachable: true };
  }
}

describe("PostgreSQL and local adapter integration", () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let database: DatabaseService;
  let audit: AuditService;
  let tokens: SessionTokenService;
  let roles: RoleAssignmentService;
  let storage: StorageAdapter;
  let adminId: string;
  let learnerId: string;
  let learnerEmail: string;
  let adminEmail: string;
  const adminPassword = "AdminTest123!";
  const learnerPassword = "LearnerTest123!";
  const userIds: string[] = [];
  const sentMail: OutgoingMail[] = [];

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL ??=
      "postgresql://qrl:qrl-local-only@localhost:5432/qrl?schema=public";
    process.env.MAILPIT_SMTP_HOST = "127.0.0.1";
    process.env.MAILPIT_SMTP_PORT = "1025";
    process.env.MAIL_FROM = "no-reply@example.com";
    const builder = Test.createTestingModule({
      imports: [AppModule, AuthModule, AuditModule],
      controllers: [TestOnlyAdminController, TestOnlyUndeclaredAdminController],
    });
    builder.overrideProvider(LEARNING_PREFERENCE_DEFINITIONS).useValue([
      {
        key: "studyMode",
        label: "Synthetic study mode",
        type: "enum",
        allowedValues: ["guided", "independent"],
        defaultValue: "guided",
      } satisfies PreferenceDefinition,
    ]);
    builder.overrideProvider(MAILER).useValue({
      send: async (message: OutgoingMail) => {
        sentMail.push(message);
      },
    });
    moduleRef = await builder.compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    database = app.get(DatabaseService);
    audit = app.get(AuditService);
    tokens = app.get(SessionTokenService);
    roles = app.get(RoleAssignmentService);
    storage = app.get<StorageAdapter>(STORAGE_ADAPTER);
    const passwordHashes = app.get(PasswordHashService);

    adminEmail = `p07-admin-${randomUUID()}@qrl.test`;
    const admin = await database.client.user.create({
      data: {
        email: adminEmail,
        passwordHash: await passwordHashes.hash(adminPassword),
        roles: { create: { role: "ADMIN" } },
      },
    });
    adminId = admin.id;
    userIds.push(admin.id);
    const learner = await database.client.user.create({
      data: {
        email: `p05-learner-${randomUUID()}@qrl.test`,
        passwordHash: await passwordHashes.hash(learnerPassword),
        emailVerifiedAt: new Date(),
      },
    });
    learnerId = learner.id;
    learnerEmail = learner.email;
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
      await database.client.user.deleteMany({
        where: { email: { startsWith: "p06-", endsWith: "@qrl.test" } },
      });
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

  it("US-050-AC1 US-050-AC2 US-050-AC3 protects admin routes and rotates cookie sessions", async () => {
    const http = request(app.getHttpServer());
    const learnerSession = await tokens.createSession(learnerId);
    const adminRoutes = enumerateAdminRoutes(app);
    expect(adminRoutes.length).toBeGreaterThanOrEqual(2);
    for (const route of adminRoutes) {
      const anonymousResponse = await sendRoute(http, route);
      expect([401, 403]).toContain(anonymousResponse.status);
      const learnerResponse = await sendRoute(
        http,
        route,
        learnerSession.accessToken,
      );
      expect([401, 403]).toContain(learnerResponse.status);
    }

    const csrf = await http.get("/api/v1/auth/web/csrf").expect(200);
    const csrfToken = csrf.body.csrfToken as string;
    const csrfCookies = normalizeCookies(csrf.headers["set-cookie"]);
    expect(csrfCookies[0]).toContain("qrl_admin_csrf=");
    expect(csrfCookies[0]).toContain("HttpOnly");
    await http.post("/api/v1/auth/web/refresh").expect(403);
    await http.post("/api/v1/auth/web/logout").expect(403);
    await http
      .post("/api/v1/auth/web/refresh")
      .set("Cookie", csrfCookies[0] ?? "")
      .set("X-CSRF-Token", csrfToken)
      .expect(401);
    const deniedLearner = await http
      .post("/api/v1/auth/web/login")
      .set("Cookie", csrfCookies[0] ?? "")
      .set("X-CSRF-Token", csrfToken)
      .send({ email: learnerEmail, password: learnerPassword })
      .expect(403);
    expect(deniedLearner.headers["set-cookie"]).toBeUndefined();

    await http
      .post("/api/v1/auth/web/login")
      .send({ email: adminEmail, password: adminPassword })
      .expect(403);
    const login = await http
      .post("/api/v1/auth/web/login")
      .set("Cookie", csrfCookies[0] ?? "")
      .set("X-CSRF-Token", csrfToken)
      .send({ email: adminEmail, password: adminPassword })
      .expect(201);
    expect(login.body.refreshToken).toBeUndefined();
    const loginCookies = normalizeCookies(login.headers["set-cookie"]);
    const refreshCookie = loginCookies.find((cookie) =>
      cookie.startsWith("qrl_admin_refresh="),
    );
    expect(refreshCookie).toContain("HttpOnly");
    expect(refreshCookie).toContain("SameSite=Strict");
    expect(refreshCookie).toContain("Path=/api/v1/auth/web");
    const adminAccessToken = login.body.accessToken as string;
    const adminResponse = await http
      .get("/api/v1/admin/session")
      .set("Authorization", `Bearer ${adminAccessToken}`)
      .expect(200);
    expect(adminResponse.body.roles).toEqual(["ADMIN"]);
    expect(adminResponse.body.permissions).toContain("admin.content-access");

    const refresh = await http
      .post("/api/v1/auth/web/refresh")
      .set(
        "Cookie",
        [csrfCookies[0]?.split(";")[0], refreshCookie?.split(";")[0]]
          .filter(Boolean)
          .join("; "),
      )
      .set("X-CSRF-Token", csrfToken)
      .expect(200);
    expect(refresh.body.refreshToken).toBeUndefined();
    expect(refresh.body.accessToken).not.toBe(adminAccessToken);
    const rotatedCookie = normalizeCookies(refresh.headers["set-cookie"]).find(
      (cookie) => cookie.startsWith("qrl_admin_refresh="),
    );
    expect(rotatedCookie).toContain("HttpOnly");

    await http
      .post("/api/v1/auth/web/logout")
      .set(
        "Cookie",
        [csrfCookies[0]?.split(";")[0], rotatedCookie?.split(";")[0]]
          .filter(Boolean)
          .join("; "),
      )
      .set("X-CSRF-Token", csrfToken)
      .expect(204);
    await expect(
      tokens.authenticateAccessToken(refresh.body.accessToken as string),
    ).rejects.toThrow();
  });
  it("US-005-AC1 US-005-AC2 US-005-AC3 serves and edits only the authenticated learner profile", async () => {
    const http = request(app.getHttpServer());
    const session = await tokens.createSession(learnerId);
    const adminSession = await tokens.createSession(adminId);

    await http.get("/api/v1/me/profile").expect(401);
    await http
      .patch("/api/v1/me/profile")
      .send({ displayName: "A" })
      .expect(401);
    const emptyProfile = await http
      .get("/api/v1/me/profile")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .query({ userId: adminId })
      .expect(200);
    expect(emptyProfile.body).toEqual({
      email: learnerEmail,
      displayName: null,
    });

    const updated = await http
      .patch("/api/v1/me/profile")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .send({ displayName: "  Synthetic Learner  " })
      .expect(200);
    expect(updated.body).toEqual({
      email: learnerEmail,
      displayName: "Synthetic Learner",
    });
    const persisted = await http
      .get("/api/v1/me/profile")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .expect(200);
    expect(persisted.body.displayName).toBe("Synthetic Learner");

    await http
      .patch("/api/v1/me/profile")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .send({ displayName: null })
      .expect(200, { email: learnerEmail, displayName: null });
    await http
      .get("/api/v1/me/profile")
      .set("Authorization", `Bearer ${adminSession.accessToken}`)
      .expect(403);
    await http
      .patch("/api/v1/me/profile")
      .set("Authorization", `Bearer ${adminSession.accessToken}`)
      .send({ displayName: "Not a learner profile" })
      .expect(403);
    await http
      .patch("/api/v1/me/profile")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .send({ userId: adminId, displayName: "Must be rejected" })
      .expect(400);
  });

  it("US-006-AC1 US-006-AC2 US-006-AC3 renders only registered preferences and preserves valid values", async () => {
    const http = request(app.getHttpServer());
    const session = await tokens.createSession(learnerId);

    await http.get("/api/v1/me/preferences").expect(401);
    await http
      .patch("/api/v1/me/preferences")
      .send({ preferences: { studyMode: "independent" } })
      .expect(401);

    const initial = await http
      .get("/api/v1/me/preferences")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .expect(200);
    expect(initial.body.preferences).toEqual([
      {
        key: "studyMode",
        label: "Synthetic study mode",
        type: "enum",
        allowedValues: ["guided", "independent"],
        defaultValue: "guided",
        value: "guided",
      },
    ]);

    await http
      .patch("/api/v1/me/preferences")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .send({ preferences: { studyMode: "independent" } })
      .expect(200);
    const invalid = await http
      .patch("/api/v1/me/preferences")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .send({
        preferences: {
          studyMode: "unsupported",
          inventedPreference: true,
        },
      })
      .expect(400);
    expect(invalid.body.code).toBe("VALIDATION_FAILED");
    const afterInvalid = await http
      .get("/api/v1/me/preferences")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .expect(200);
    expect(afterInvalid.body.preferences[0].value).toBe("independent");

    const adminSession = await tokens.createSession(adminId);
    await http
      .get("/api/v1/me/preferences")
      .set("Authorization", `Bearer ${adminSession.accessToken}`)
      .expect(403);
    await http
      .patch("/api/v1/me/preferences")
      .set("Authorization", `Bearer ${adminSession.accessToken}`)
      .send({ preferences: { studyMode: "independent" } })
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

  it("registers, verifies email, signs in, recovers, resets, and revokes sessions", async () => {
    const http = request(app.getHttpServer());
    const email = `p06-${randomUUID()}@qrl.test`;
    const initialPassword = "StrongPass1!";
    const resetPassword = "DifferentPass2!";

    const firstRegistration = await http
      .post("/api/v1/auth/register")
      .send({
        fullName: "Synthetic Test Learner",
        email: email.toUpperCase(),
        password: initialPassword,
        confirmPassword: initialPassword,
      })
      .expect(202);
    expect(sentMail).toHaveLength(1);
    expect(sentMail[0]?.text).toContain("/api/v1/auth/verify-email?token=");
    const expiredVerification =
      await database.client.emailVerificationToken.findFirstOrThrow({
        where: { user: { email } },
      });
    await database.client.emailVerificationToken.update({
      where: { id: expiredVerification.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    const expiredVerificationLink =
      sentMail[0]?.text.match(/https?:\/\/\S+/)?.[0];
    const expiredVerificationToken = expiredVerificationLink
      ? new URL(expiredVerificationLink).searchParams.get("token")
      : null;
    await http
      .get("/api/v1/auth/verify-email")
      .query({ token: expiredVerificationToken })
      .expect(401);
    await http
      .post("/api/v1/auth/verification/request")
      .send({ email })
      .expect(202);
    const verificationLink = sentMail.at(-1)?.text.match(/https?:\/\/\S+/)?.[0];
    const verificationToken = verificationLink
      ? new URL(verificationLink).searchParams.get("token")
      : null;
    expect(verificationToken).toBeTruthy();
    await http
      .get("/api/v1/auth/verify-email")
      .query({ token: verificationToken })
      .expect(200);
    await http
      .get("/api/v1/auth/verify-email")
      .query({ token: verificationToken })
      .expect(401);
    await http
      .post("/api/v1/auth/verification/request")
      .send({ email: `missing-${randomUUID()}@qrl.test` })
      .expect(202);

    const login = await http
      .post("/api/v1/auth/login")
      .send({ email, password: initialPassword })
      .expect(201);
    const priorAccessToken = login.body.accessToken as string;
    expect(login.body.refreshToken).toBeTruthy();
    await http.get("/api/v1/session/current").expect(401);
    await http
      .get("/api/v1/session/current")
      .set("Authorization", `Bearer ${priorAccessToken}`)
      .expect(200, { authenticated: true });
    const rotated = await http
      .post("/api/v1/auth/refresh")
      .send({ token: login.body.refreshToken })
      .expect(201);
    expect(rotated.body.refreshToken).not.toBe(login.body.refreshToken);
    await http
      .post("/api/v1/auth/refresh")
      .send({ token: login.body.refreshToken })
      .expect(401);
    await expect(
      tokens.authenticateAccessToken(rotated.body.accessToken),
    ).rejects.toThrow();
    const invalidKnown = await http
      .post("/api/v1/auth/login")
      .send({ email, password: "incorrect" })
      .expect(401);
    const invalidUnknown = await http
      .post("/api/v1/auth/login")
      .send({
        email: `missing-${randomUUID()}@qrl.test`,
        password: "incorrect",
      })
      .expect(401);
    expect(invalidKnown.body.code).toBe(invalidUnknown.body.code);
    expect(invalidKnown.body.message).toBe(invalidUnknown.body.message);

    const unknownRecovery = await http
      .post("/api/v1/auth/recovery/request")
      .send({ email: `missing-${randomUUID()}@qrl.test` })
      .expect(202);
    const knownRecovery = await http
      .post("/api/v1/auth/recovery/request")
      .send({ email })
      .expect(202);
    expect(knownRecovery.body).toEqual(unknownRecovery.body);
    const staleRecoveryMessage = sentMail.at(-1)?.text ?? "";
    const staleRecoveryLink = staleRecoveryMessage.match(/https?:\/\/\S+/)?.[0];
    const staleRecoveryToken = staleRecoveryLink
      ? new URL(staleRecoveryLink).searchParams.get("token")
      : null;
    await http
      .post("/api/v1/auth/recovery/request")
      .send({ email })
      .expect(202);
    const recoveryMessage = sentMail.at(-1)?.text ?? "";
    const recoveryLink = recoveryMessage.match(/https?:\/\/\S+/)?.[0];
    const recoveryToken = recoveryLink
      ? new URL(recoveryLink).searchParams.get("token")
      : null;
    expect(recoveryToken).toBeTruthy();
    const user = await database.client.user.findUniqueOrThrow({
      where: { email },
    });
    const currentRecovery =
      await database.client.recoveryToken.findFirstOrThrow({
        where: { userId: user.id, usedAt: null },
        orderBy: { createdAt: "desc" },
      });
    await database.client.recoveryToken.update({
      where: { id: currentRecovery.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await http
      .post("/api/v1/auth/recovery/confirm")
      .send({ token: recoveryToken, password: resetPassword })
      .expect(401);
    await http
      .post("/api/v1/auth/recovery/request")
      .send({ email })
      .expect(202);
    const validRecoveryMessage = sentMail.at(-1)?.text ?? "";
    const validRecoveryLink = validRecoveryMessage.match(/https?:\/\/\S+/)?.[0];
    const validRecoveryToken = validRecoveryLink
      ? new URL(validRecoveryLink).searchParams.get("token")
      : null;
    await http
      .post("/api/v1/auth/recovery/confirm")
      .send({ token: staleRecoveryToken, password: resetPassword })
      .expect(401);
    const recoveryPage = await http
      .get("/api/v1/auth/recovery")
      .query({ token: validRecoveryToken })
      .expect(200);
    expect(recoveryPage.text).toContain('name="confirmPassword"');
    expect(recoveryPage.text).toContain("/api/v1/auth/recovery/confirm-form");
    await http
      .post("/api/v1/auth/recovery/confirm-form")
      .type("form")
      .send({
        token: validRecoveryToken,
        password: resetPassword,
        confirmPassword: `${resetPassword}mismatch`,
      })
      .expect(400);
    await http
      .post("/api/v1/auth/recovery/confirm-form")
      .type("form")
      .send({
        token: validRecoveryToken,
        password: resetPassword,
        confirmPassword: resetPassword,
      })
      .expect(200);
    await http
      .post("/api/v1/auth/recovery/confirm")
      .send({ token: validRecoveryToken, password: resetPassword })
      .expect(401);
    await expect(
      tokens.authenticateAccessToken(priorAccessToken),
    ).rejects.toThrow();
    const resetLogin = await http
      .post("/api/v1/auth/login")
      .send({ email, password: resetPassword })
      .expect(201);
    await http
      .post("/api/v1/auth/logout")
      .send({ token: resetLogin.body.refreshToken })
      .expect(204);
    await expect(
      tokens.authenticateAccessToken(resetLogin.body.accessToken),
    ).rejects.toThrow();

    const duplicate = await http
      .post("/api/v1/auth/register")
      .send({
        fullName: "Synthetic Test Learner",
        email,
        password: initialPassword,
        confirmPassword: initialPassword,
      })
      .expect(202);
    expect(duplicate.body).toEqual(firstRegistration.body);
    await http
      .post("/api/v1/auth/register")
      .send({
        fullName: "Synthetic Test Learner",
        email: `weak-${randomUUID()}@qrl.test`,
        password: "weak",
        confirmPassword: "weak",
      })
      .expect(400);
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
    const rateKey = `p05-rate-limit-${randomUUID()}`;
    const first = await guard.canActivate(rateContext(rateKey));
    expect(first).toBe(true);
    await expect(guard.canActivate(rateContext(rateKey))).rejects.toThrow(
      "Request rate limit exceeded.",
    );
  });
});

function normalizeCookies(cookies: unknown): string[] {
  if (typeof cookies === "string") return [cookies];
  if (Array.isArray(cookies)) {
    return cookies.filter(
      (cookie): cookie is string => typeof cookie === "string",
    );
  }
  return [];
}

type EnumeratedRoute = { method: string; path: string };

function enumerateAdminRoutes(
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
    if (!route.path.startsWith("/api/v1/admin")) return [];
    const routePath = route.path;
    return Object.entries(route.methods ?? {})
      .filter(([, enabled]) => enabled)
      .map(([method]) => ({ method: method.toUpperCase(), path: routePath }));
  });
}

async function sendRoute(
  http: ReturnType<typeof request>,
  route: EnumeratedRoute,
  accessToken?: string,
) {
  const method = route.method.toLowerCase();
  const response = await fetchRequest(http, method, route.path, accessToken);
  return response;
}

function fetchRequest(
  http: ReturnType<typeof request>,
  method: string,
  path: string,
  accessToken?: string,
) {
  const supported = ["get", "post", "put", "patch", "delete"] as const;
  if (!supported.includes(method as (typeof supported)[number])) {
    throw new Error(`Unsupported admin route method: ${method}`);
  }
  const send = http[method as (typeof supported)[number]](path);
  return accessToken
    ? send.set("Authorization", `Bearer ${accessToken}`)
    : send;
}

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
