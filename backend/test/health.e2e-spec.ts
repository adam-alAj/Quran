import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { DatabaseService } from "../src/database/database.service.js";

describe("health endpoints (integration)", () => {
  let app: INestApplication;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL ??=
      "postgresql://qrl:qrl-local-only@localhost:5432/qrl?schema=public";
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it("returns liveness and echoes a valid request id", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/health/live")
      .set("x-request-id", "health-test-01")
      .expect(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(response.headers["x-request-id"]).toBe("health-test-01");
  });

  it("returns readiness only when PostgreSQL answers", async () => {
    await request(app.getHttpServer())
      .get("/api/v1/health/ready")
      .expect(200, { status: "ready" });
  });

  it("creates, reads, and deletes a database record", async () => {
    const database = app.get(DatabaseService);
    const id = randomUUID();

    try {
      const created = await database.client.serviceProbe.create({
        data: { id },
      });
      expect(created.id).toBe(id);

      const found = await database.client.serviceProbe.findUnique({
        where: { id },
      });
      expect(found?.id).toBe(id);
    } finally {
      await database.client.serviceProbe.deleteMany({
        where: { id },
      });
    }
  });
});
