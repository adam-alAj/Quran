import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { DatabaseService } from "../src/database/database.service.js";
import { PasswordHashService } from "../src/auth/password-hash.service.js";
import { SessionTokenService } from "../src/auth/session-token.service.js";
import { PublishCheckRegistry } from "../src/publication/publish-checks.js";
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from "../src/storage/storage.port.js";
import { canonicalJson } from "../src/content/quran-source-import.service.js";

let nextPosition = 500_000 + Math.floor(Math.random() * 100_000);

function firstVersionId(item: { versions: Array<{ id: string }> }): string {
  const version = item.versions[0];
  if (!version) throw new Error("Fixture item has no version.");
  return version.id;
}

function uniquePosition(): number {
  nextPosition += 1;
  return nextPosition;
}

describe("EP-20 publication and catalog updates", () => {
  let app: INestApplication;
  let database: DatabaseService;
  let storage: StorageAdapter;
  let checks: PublishCheckRegistry;
  let adminToken: string;
  let learnerToken: string;
  let adminId: string;
  const itemIds: string[] = [];
  const sourceIds: string[] = [];
  const audioIds: string[] = [];
  const userIds: string[] = [];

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
    await app.init();
    database = app.get(DatabaseService);
    storage = app.get<StorageAdapter>(STORAGE_ADAPTER);
    checks = app.get(PublishCheckRegistry);
    const tokens = app.get(SessionTokenService);
    const admin = await database.client.user.create({
      data: {
        email: `ep20-admin-${randomUUID()}@qrl.test`,
        passwordHash: await app.get(PasswordHashService).hash("AdminTest123!"),
        roles: { create: { role: "ADMIN" } },
      },
    });
    adminId = admin.id;
    userIds.push(admin.id);
    adminToken = (await tokens.createSession(admin.id)).accessToken;
    const learner = await database.client.user.create({
      data: {
        email: `ep20-learner-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        roles: { create: { role: "LEARNER" } },
      },
    });
    userIds.push(learner.id);
    learnerToken = (await tokens.createSession(learner.id)).accessToken;
  });

  afterAll(async () => {
    for (const id of audioIds) {
      const asset = await database?.client.audioAsset.findUnique({
        where: { id },
      });
      if (asset) await storage.remove(asset.objectKey).catch(() => undefined);
    }
    if (audioIds.length) {
      await database.client.audioAsset.deleteMany({
        where: { id: { in: audioIds } },
      });
    }
    for (const id of [...itemIds].reverse()) {
      await database?.client.contentItem.deleteMany({ where: { id } });
    }
    if (sourceIds.length) {
      await database.client.quranVerse.deleteMany({
        where: { sourceId: { in: sourceIds } },
      });
      await database.client.quranSource.deleteMany({
        where: { id: { in: sourceIds } },
      });
    }
    if (userIds.length) {
      await database.client.session.deleteMany({
        where: { userId: { in: userIds } },
      });
      await database.client.userRole.deleteMany({
        where: { userId: { in: userIds } },
      });
      await database.client.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await app?.close();
  });

  it("US-056-AC2 US-057-AC1 publishes an approved version atomically and serves it with ETags", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: false });
    const stageVersion = firstVersionId(context.stage);
    const lessonVersion = firstVersionId(context.lesson);

    // Draft publication is blocked.
    const draftAttempt = await http
      .post(`/api/v1/admin/versions/${lessonVersion}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(409);
    expect(draftAttempt.body.code).toBe("CONTENT_NOT_APPROVED");

    await submitAndApprove(lessonVersion);
    const queue = await http
      .get("/api/v1/admin/publish-queue")
      .set("authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(
      queue.body.some((entry: { id: string }) => entry.id === lessonVersion),
    ).toBe(true);

    const published = await http
      .post(`/api/v1/admin/versions/${lessonVersion}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    expect(published.body.version.state).toBe("PUBLISHED");
    expect(published.body.item.publishedVersionId).toBe(lessonVersion);
    expect(published.body.idempotent).toBe(false);

    const itemRow = await database.client.contentItem.findUniqueOrThrow({
      where: { id: context.lesson.id },
    });
    expect(itemRow.publishedVersionId).toBe(lessonVersion);
    const auditRows = await database.client.auditLog.findMany({
      where: {
        entityId: lessonVersion,
        action: "content.version.published",
      },
    });
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]).toMatchObject({
      actorId: adminId,
      entityType: "content_version",
    });
    expect(auditRows[0]?.data).toMatchObject({
      itemId: context.lesson.id,
      previousState: "APPROVED",
      state: "PUBLISHED",
      reactivated: false,
    });

    // Publish is idempotent on retry.
    const retry = await http
      .post(`/api/v1/admin/versions/${lessonVersion}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    expect(retry.body.idempotent).toBe(true);
    expect(retry.body.item.publishedVersionId).toBe(lessonVersion);
    expect(
      await database.client.auditLog.count({
        where: { entityId: lessonVersion, action: "content.version.published" },
      }),
    ).toBe(1);

    const curriculum = await http
      .get("/api/v1/catalog/curriculum")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(curriculum.headers.etag).toBe(`"${curriculum.body.version}"`);
    expect(curriculum.headers["cache-control"]).toBe("no-cache");
    const stageEntry = curriculum.body.stages.find(
      (entry: { id: string }) => entry.id === context.stage.id,
    );
    expect(stageEntry).toMatchObject({
      titleAr: "Synthetic stage fixture",
      versionId: stageVersion,
    });
    expect(stageEntry.topics[0]).toMatchObject({
      id: context.topic.id,
      titleAr: "Synthetic topic fixture",
      lessonCount: 1,
    });

    const topicLessons = await http
      .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(topicLessons.headers.etag).toBe(`"${topicLessons.body.version}"`);
    expect(topicLessons.body.lessons[0]).toMatchObject({
      id: context.lesson.id,
      versionId: lessonVersion,
      titleAr: "Synthetic published lesson",
    });

    const detail = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(detail.headers.etag).toBe(`"${detail.body.version}"`);
    expect(detail.body.lesson).toMatchObject({
      id: context.lesson.id,
      versionId: lessonVersion,
      titleAr: "Synthetic published lesson",
    });
    expect(detail.body.lesson.verses[0]).toMatchObject({
      text: "بَت",
      surahNameAr: "سورة تجريبية",
    });
    expect(detail.body.lesson.examples[0].annotations[0]).toMatchObject({
      ruleId: context.rule.id,
      ruleNameAr: "Synthetic rule",
    });
    expect(detail.body.lesson.audio[0]).toMatchObject({
      id: context.audioAssetId,
      reciterNameAr: "Synthetic reciter fixture",
    });
    expect(detail.body.lesson.audio[0].signedUrl).toContain("X-Amz-Signature");

    // Conditional request with the current ETag returns 304.
    await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .set("if-none-match", detail.headers.etag as string)
      .expect(304);
  });

  it("US-056-AC1 blocks Draft and Under Review publication and protects the new endpoints", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: false });
    const versionId = firstVersionId(context.lesson);

    const draft = await http
      .post(`/api/v1/admin/versions/${versionId}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(409);
    expect(draft.body.code).toBe("CONTENT_NOT_APPROVED");

    await http
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    const underReview = await http
      .post(`/api/v1/admin/versions/${versionId}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(409);
    expect(underReview.body.code).toBe("CONTENT_NOT_APPROVED");
    const stillDraft = await database.client.contentVersion.findUniqueOrThrow({
      where: { id: versionId },
    });
    expect(stillDraft.state).toBe("UNDER_REVIEW");

    const curriculum = await http
      .get("/api/v1/catalog/curriculum")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    const topicLessons = await http
      .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(topicLessons.body.lessons).toEqual([]);
    expect(JSON.stringify(curriculum.body)).not.toContain(
      "Synthetic unapproved lesson",
    );

    // Authorization and validation for every new endpoint.
    await http.get("/api/v1/admin/publish-queue").expect(401);
    await http
      .get("/api/v1/admin/publish-queue")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(403);
    await http.post(`/api/v1/admin/versions/${versionId}/publish`).expect(401);
    await http
      .post(`/api/v1/admin/versions/${versionId}/publish`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(403);
    await http
      .post("/api/v1/admin/versions/not-a-uuid/publish")
      .set("authorization", `Bearer ${adminToken}`)
      .expect(400);
    await http
      .post(`/api/v1/admin/versions/${randomUUID()}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(404);

    for (const path of [
      "/api/v1/catalog/curriculum",
      `/api/v1/catalog/topics/${context.topic.id}/lessons`,
      `/api/v1/catalog/lessons/${context.lesson.id}`,
      "/api/v1/catalog/disclaimer",
    ]) {
      await http.get(path).expect(401);
      await http
        .get(path)
        .set("authorization", `Bearer ${adminToken}`)
        .expect(403);
    }
    await http
      .get("/api/v1/catalog/topics/not-a-uuid/lessons")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(400);
    await http
      .get("/api/v1/catalog/lessons/not-a-uuid")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(400);
    await http
      .get(`/api/v1/catalog/topics/${randomUUID()}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(404);
    await http
      .get(`/api/v1/catalog/lessons/${randomUUID()}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(404);
  });

  it("US-056-AC3 requires review and approval again after an edit and rejects tampered hashes", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: true });
    const originalVersionId = firstVersionId(context.lesson);

    await http
      .patch(`/api/v1/admin/versions/${originalVersionId}`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        lockVersion: 3,
        payload: { titleAr: "Synthetic changed after approval" },
      })
      .expect(409);

    const nextDraft = await http
      .post(`/api/v1/admin/items/${context.lesson.id}/versions`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await http
      .patch(`/api/v1/admin/versions/${nextDraft.body.id}`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        lockVersion: nextDraft.body.lockVersion,
        payload: {
          ...(nextDraft.body.payload as Record<string, unknown>),
          titleAr: "Synthetic revised after approval",
        },
      })
      .expect(200);
    const blocked = await http
      .post(`/api/v1/admin/versions/${nextDraft.body.id}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(409);
    expect(blocked.body.code).toBe("CONTENT_NOT_APPROVED");

    await submitAndApprove(nextDraft.body.id as string);
    const published = await http
      .post(`/api/v1/admin/versions/${nextDraft.body.id}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    expect(published.body.item.publishedVersionId).toBe(nextDraft.body.id);

    // Tampered hash: an Approved row whose stored hash differs from its payload.
    const source = await database.client.contentVersion.findUniqueOrThrow({
      where: { id: nextDraft.body.id },
    });
    const forged = await database.client.contentVersion.create({
      data: {
        itemId: context.lesson.id,
        number: source.number + 1,
        state: "APPROVED",
        payload: source.payload as never,
        contentHash: "f".repeat(64),
        authorId: adminId,
      },
    });
    const tampered = await http
      .post(`/api/v1/admin/versions/${forged.id}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(409);
    expect(tampered.body.code).toBe("CONTENT_HASH_MISMATCH");
    const unchanged = await database.client.contentItem.findUniqueOrThrow({
      where: { id: context.lesson.id },
    });
    expect(unchanged.publishedVersionId).toBe(nextDraft.body.id);
  });

  it("US-057-AC3 US-058-AC1 US-058-AC3 serves published updates and keeps the prior version while an update is unapproved", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: true });
    const v1 = firstVersionId(context.lesson);

    const first = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(first.body.lesson.titleAr).toBe("Synthetic published lesson");
    expect(first.body.lesson.versionId).toBe(v1);

    const draft = await http
      .post(`/api/v1/admin/items/${context.lesson.id}/versions`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await http
      .patch(`/api/v1/admin/versions/${draft.body.id}`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        lockVersion: draft.body.lockVersion,
        payload: {
          ...(draft.body.payload as Record<string, unknown>),
          titleAr: "Synthetic updated lesson",
        },
      })
      .expect(200);
    await http
      .post(`/api/v1/admin/versions/${draft.body.id}/submit`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    // Under Review update is not served.
    const whileReview = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(whileReview.body.lesson.versionId).toBe(v1);
    expect(whileReview.body.lesson.titleAr).toBe("Synthetic published lesson");
    expect(whileReview.headers.etag).toBe(first.headers.etag);

    // Approved but not yet published update keeps the prior version live.
    await http
      .post(`/api/v1/admin/versions/${draft.body.id}/approve`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({})
      .expect(201);
    const beforePublish = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(beforePublish.body.lesson.versionId).toBe(v1);
    expect(beforePublish.body.lesson.titleAr).toBe(
      "Synthetic published lesson",
    );

    await http
      .post(`/api/v1/admin/versions/${draft.body.id}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);

    const updated = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(updated.body.lesson.versionId).toBe(draft.body.id);
    expect(updated.body.lesson.titleAr).toBe("Synthetic updated lesson");
    expect(updated.headers.etag).not.toBe(first.headers.etag);
    // A client holding the old ETag gets the new representation.
    const revalidated = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .set("if-none-match", first.headers.etag as string)
      .expect(200);
    expect(revalidated.body.lesson.titleAr).toBe("Synthetic updated lesson");
    expect(revalidated.headers.etag).toBe(updated.headers.etag);
    const lessons = await http
      .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(lessons.body.lessons[0]).toMatchObject({
      id: context.lesson.id,
      versionId: draft.body.id,
      titleAr: "Synthetic updated lesson",
    });
  });

  it("US-057-AC2 a simulated mid-transaction failure leaves the old version live and retry succeeds", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: true });
    const v1 = firstVersionId(context.lesson);
    const draft = await http
      .post(`/api/v1/admin/items/${context.lesson.id}/versions`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await http
      .patch(`/api/v1/admin/versions/${draft.body.id}`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        lockVersion: draft.body.lockVersion,
        payload: {
          ...(draft.body.payload as Record<string, unknown>),
          titleAr: "Synthetic retry lesson",
        },
      })
      .expect(200);
    await submitAndApprove(draft.body.id as string);

    let shouldFail = true;
    const failingCheck = {
      name: "test-simulated-failure",
      run: async () => {
        if (shouldFail) throw new Error("Simulated mid-transaction failure");
        return [];
      },
    };
    checks.register(failingCheck);
    try {
      const failed = await http
        .post(`/api/v1/admin/versions/${draft.body.id}/publish`)
        .set("authorization", `Bearer ${adminToken}`);
      expect(failed.status).toBeGreaterThanOrEqual(500);
      expect(failed.status).not.toBe(201);

      const itemRow = await database.client.contentItem.findUniqueOrThrow({
        where: { id: context.lesson.id },
      });
      expect(itemRow.publishedVersionId).toBe(v1);
      const pendingVersion =
        await database.client.contentVersion.findUniqueOrThrow({
          where: { id: draft.body.id },
        });
      expect(pendingVersion.state).toBe("APPROVED");
      expect(
        await database.client.auditLog.count({
          where: {
            entityId: draft.body.id,
            action: "content.version.published",
          },
        }),
      ).toBe(0);
      const stillOld = await http
        .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200);
      expect(stillOld.body.lesson.versionId).toBe(v1);
      expect(stillOld.body.lesson.titleAr).toBe("Synthetic published lesson");

      shouldFail = false;
      const retried = await http
        .post(`/api/v1/admin/versions/${draft.body.id}/publish`)
        .set("authorization", `Bearer ${adminToken}`)
        .expect(201);
      expect(retried.body.item.publishedVersionId).toBe(draft.body.id);
      const nowNew = await http
        .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200);
      expect(nowNew.body.lesson.titleAr).toBe("Synthetic retry lesson");
    } finally {
      checks.unregister("test-simulated-failure");
    }
  });

  it("US-056-AC1 publish checks block unpublished parents and rules, withdrawn audio and duplicate positions", async () => {
    const http = request(app.getHttpServer());

    // Unpublished parent: topic stays Draft.
    const stage = await createItem("STAGE", {
      titleAr: "Synthetic check stage",
    });
    await approveAndPublish(firstVersionId(stage));
    const draftTopic = await createItem(
      "TOPIC",
      { titleAr: "Synthetic check topic" },
      stage.id,
    );
    const shared = await createSharedMedia();
    const lessonUnderDraftTopic = await createLesson(
      draftTopic.id,
      "Synthetic lesson under draft topic",
      shared,
    );
    await submitAndApprove(firstVersionId(lessonUnderDraftTopic));
    const parentFailure = await http
      .post(
        `/api/v1/admin/versions/${firstVersionId(lessonUnderDraftTopic)}/publish`,
      )
      .set("authorization", `Bearer ${adminToken}`)
      .expect(422);
    expect(parentFailure.body.code).toBe("PUBLISH_CHECKS_FAILED");
    const parentChecks = (
      parentFailure.body.fields.failedChecks as Array<{ check: string }>
    ).map((failure) => failure.check);
    expect(parentChecks).toContain("published-parent-and-rules");

    // Unpublished referenced rule.
    const topic = await createItem(
      "TOPIC",
      { titleAr: "Synthetic published check topic" },
      stage.id,
    );
    await approveAndPublish(firstVersionId(topic));
    const draftRule = await createItem("TAJWEED_RULE", {
      nameAr: "Synthetic draft rule",
    });
    const lessonWithDraftRule = await createLesson(
      topic.id,
      "Synthetic lesson with draft rule",
      { ...shared, ruleId: draftRule.id },
    );
    await submitAndApprove(firstVersionId(lessonWithDraftRule));
    const ruleFailure = await http
      .post(
        `/api/v1/admin/versions/${firstVersionId(lessonWithDraftRule)}/publish`,
      )
      .set("authorization", `Bearer ${adminToken}`)
      .expect(422);
    expect(
      (ruleFailure.body.fields.failedChecks as Array<{ check: string }>).map(
        (failure) => failure.check,
      ),
    ).toContain("published-parent-and-rules");

    // Withdrawn audio and cleared rights reference on a publishable lesson.
    const lessonWithAudio = await createLesson(
      topic.id,
      "Synthetic lesson with withdrawn audio",
      shared,
    );
    await submitAndApprove(firstVersionId(lessonWithAudio));
    await database.client.audioAsset.update({
      where: { id: shared.audioAssetId },
      data: { withdrawnAt: new Date() },
    });
    const withdrawnFailure = await http
      .post(`/api/v1/admin/versions/${firstVersionId(lessonWithAudio)}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(422);
    expect(
      (
        withdrawnFailure.body.fields.failedChecks as Array<{ check: string }>
      ).map((failure) => failure.check),
    ).toContain("non-withdrawn-audio");
    await database.client.audioAsset.update({
      where: { id: shared.audioAssetId },
      data: { withdrawnAt: null, rightsRef: "   " },
    });
    const rightsFailure = await http
      .post(`/api/v1/admin/versions/${firstVersionId(lessonWithAudio)}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(422);
    expect(
      (rightsFailure.body.fields.failedChecks as Array<{ check: string }>).map(
        (failure) => failure.check,
      ),
    ).toContain("rights-reference");
    await database.client.audioAsset.update({
      where: { id: shared.audioAssetId },
      data: { rightsRef: "test-only rights placeholder" },
    });
    await http
      .post(`/api/v1/admin/versions/${firstVersionId(lessonWithAudio)}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);

    // Duplicate sibling position.
    const sibling = await createLesson(
      topic.id,
      "Synthetic duplicate position lesson",
      shared,
    );
    await submitAndApprove(firstVersionId(sibling));
    await database.client.contentItem.update({
      where: { id: sibling.id },
      data: { position: lessonWithAudio.position },
    });
    const positionFailure = await http
      .post(`/api/v1/admin/versions/${firstVersionId(sibling)}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(422);
    expect(
      (
        positionFailure.body.fields.failedChecks as Array<{ check: string }>
      ).map((failure) => failure.check),
    ).toContain("unique-sibling-position");
  });

  it("US-051-AC3 D-28 hides retired content from the catalog and requires review and approval to reactivate", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: true });

    const before = await http
      .get("/api/v1/catalog/curriculum")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(JSON.stringify(before.body).includes(context.topic.id)).toBe(true);

    const retired = await http
      .post(`/api/v1/admin/items/${context.topic.id}/temporary-hide`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    expect(retired.body.hiddenAt).toBeTruthy();

    const curriculum = await http
      .get("/api/v1/catalog/curriculum")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(curriculum.headers.etag).not.toBe(before.headers.etag);
    expect(JSON.stringify(curriculum.body)).not.toContain(context.topic.id);
    const topicLessons = await http
      .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(404);
    expect(topicLessons.body.code).toBe("CATALOG_NOT_FOUND");
    const lesson = await http
      .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(404);
    expect(lesson.body.code).toBe("CATALOG_NOT_FOUND");

    // Republishing the already published version is not enough to reactivate.
    const topicVersionId = firstVersionId(context.topic);
    const reactivate = await http
      .post(`/api/v1/admin/versions/${topicVersionId}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(409);
    expect(reactivate.body.code).toBe("REACTIVATION_APPROVAL_REQUIRED");

    const freshDraft = await http
      .post(`/api/v1/admin/items/${context.topic.id}/versions`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await http
      .patch(`/api/v1/admin/versions/${freshDraft.body.id}`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        lockVersion: freshDraft.body.lockVersion,
        payload: {
          ...(freshDraft.body.payload as Record<string, unknown>),
          titleAr: "Synthetic reactivated topic",
        },
      })
      .expect(200);
    await submitAndApprove(freshDraft.body.id as string);
    const republished = await http
      .post(`/api/v1/admin/versions/${freshDraft.body.id}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    expect(republished.body.reactivated).toBe(true);
    expect(republished.body.item.hiddenAt).toBeNull();
    const reactivatedAudit = await database.client.auditLog.findFirst({
      where: { entityId: context.topic.id, action: "content.item.reactivated" },
    });
    expect(reactivatedAudit).not.toBeNull();

    const visibleAgain = await http
      .get("/api/v1/catalog/curriculum")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(JSON.stringify(visibleAgain.body)).toContain(context.topic.id);
    const lessonsAgain = await http
      .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(lessonsAgain.body.lessons[0].id).toBe(context.lesson.id);

    // Retiring a lesson removes it from the topic lessons list.
    await http
      .post(`/api/v1/admin/items/${context.lesson.id}/temporary-hide`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    const afterLessonRetire = await http
      .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(afterLessonRetire.body.lessons).toEqual([]);
  });

  it("serves the published disclaimer and keeps unapproved content out of every catalog response", async () => {
    const http = request(app.getHttpServer());
    const context = await createContext({ publishLesson: true });

    const draftLesson = await createItem(
      "LESSON",
      {
        titleAr: "SECRET DRAFT TITLE 7f3a",
        examples: [],
      },
      context.topic.id,
    );
    const draftRevision = await http
      .post(`/api/v1/admin/items/${context.lesson.id}/versions`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await http
      .patch(`/api/v1/admin/versions/${draftRevision.body.id}`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        lockVersion: draftRevision.body.lockVersion,
        payload: {
          ...(draftRevision.body.payload as Record<string, unknown>),
          titleAr: "SECRET REVISION TITLE 9c1b",
        },
      })
      .expect(200);
    const unpublishedVersion =
      await database.client.contentVersion.findUniqueOrThrow({
        where: { id: draftRevision.body.id },
      });

    const disclaimer = await createItem("DISCLAIMER", {
      textAr: "Synthetic disclaimer text",
    });
    await submitAndApprove(firstVersionId(disclaimer));
    await http
      .post(`/api/v1/admin/versions/${firstVersionId(disclaimer)}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    const disclaimerReply = await http
      .get("/api/v1/catalog/disclaimer")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(200);
    expect(disclaimerReply.body).toMatchObject({
      id: disclaimer.id,
      versionId: firstVersionId(disclaimer),
      textAr: "Synthetic disclaimer text",
    });
    expect(disclaimerReply.headers.etag).toBe(
      `"${disclaimerReply.body.version}"`,
    );

    const responses = await Promise.all([
      http
        .get("/api/v1/catalog/curriculum")
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200),
      http
        .get(`/api/v1/catalog/topics/${context.topic.id}/lessons`)
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200),
      http
        .get(`/api/v1/catalog/lessons/${context.lesson.id}`)
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200),
      http
        .get("/api/v1/catalog/disclaimer")
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200),
    ]);
    const combined = responses
      .map((reply) => JSON.stringify(reply.body))
      .join("\n");
    expect(combined).not.toContain("SECRET DRAFT TITLE 7f3a");
    expect(combined).not.toContain("SECRET REVISION TITLE 9c1b");
    expect(combined).not.toContain(draftLesson.id);
    expect(combined).not.toContain(draftRevision.body.id as string);
    expect(combined).not.toContain(unpublishedVersion.contentHash);
    expect(combined).not.toContain("authorId");
    expect(combined).not.toContain(context.rule.versionId as string);

    // Hiding the disclaimer removes it from learner responses.
    await http
      .post(`/api/v1/admin/items/${disclaimer.id}/temporary-hide`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    const otherPublished = await database.client.contentItem.findFirst({
      where: {
        type: "DISCLAIMER",
        id: { not: disclaimer.id },
        hiddenAt: null,
        publishedVersionId: { not: null },
        publishedVersion: { is: { state: "PUBLISHED" } },
      },
      select: { id: true },
    });
    if (otherPublished) {
      const other = await http
        .get("/api/v1/catalog/disclaimer")
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(200);
      expect(other.body.id).not.toBe(disclaimer.id);
    } else {
      const gone = await http
        .get("/api/v1/catalog/disclaimer")
        .set("authorization", `Bearer ${learnerToken}`)
        .expect(404);
      expect(gone.body.code).toBe("CATALOG_NOT_FOUND");
    }
  });

  function client() {
    return request(app.getHttpServer());
  }

  async function submitAndApprove(versionId: string) {
    const agent = client();
    await agent
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await agent
      .post(`/api/v1/admin/versions/${versionId}/approve`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({})
      .expect(201);
  }

  async function approveAndPublish(versionId: string) {
    const agent = client();
    await agent
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
    await agent
      .post(`/api/v1/admin/versions/${versionId}/approve`)
      .set("authorization", `Bearer ${adminToken}`)
      .send({})
      .expect(201);
    await agent
      .post(`/api/v1/admin/versions/${versionId}/publish`)
      .set("authorization", `Bearer ${adminToken}`)
      .expect(201);
  }

  async function createItem(
    type: string,
    payload: Record<string, unknown>,
    parentId?: string,
  ) {
    const agent = client();
    const response = await agent
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${adminToken}`)
      .send({
        type,
        position: uniquePosition(),
        ...(parentId ? { parentId } : {}),
        payload,
      })
      .expect(201);
    itemIds.push(response.body.id as string);
    return response.body as {
      id: string;
      position: number;
      versions: Array<{ id: string; payload: Record<string, unknown> }>;
    };
  }

  async function createSharedMedia() {
    const agent = client();
    const text = "بَت";
    const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
    const sourceData = {
      sourceKey: `synthetic-publication-${randomUUID()}`,
      name: "Synthetic publication source",
      edition: "Test fixture edition",
      riwayah: "test-only",
      approvalRef: "synthetic E2E fixture only",
      verses: [
        {
          surahNo: 1,
          surahNameAr: "سورة تجريبية",
          ayahNo: 1,
          text,
          textSha256,
        },
      ],
    };
    const manifest = {
      ...sourceData,
      checksum: createHash("sha256")
        .update(canonicalJson(sourceData), "utf8")
        .digest("hex"),
    };
    const imported = await agent
      .post("/api/v1/admin/verses/import")
      .set("authorization", `Bearer ${adminToken}`)
      .send(manifest)
      .expect(201);
    sourceIds.push(imported.body.sourceId as string);
    const verse = await database.client.quranVerse.findFirstOrThrow({
      where: { sourceId: imported.body.sourceId as string },
    });
    const rule = await createItem("TAJWEED_RULE", {
      nameAr: "Synthetic rule",
    });
    await approveAndPublish(firstVersionId(rule));
    const reciter = await createItem("RECITER", {
      nameAr: "Synthetic reciter fixture",
    });
    await approveAndPublish(firstVersionId(reciter));
    const reciterId = (
      await database.client.reciter.findUniqueOrThrow({
        where: { contentItemId: reciter.id },
      })
    ).id;
    const uploaded = await agent
      .post("/api/v1/admin/audio")
      .set("authorization", `Bearer ${adminToken}`)
      .field("reciterId", reciterId)
      .field("source", "Synthetic E2E fixture")
      .field("rightsRef", "test-only rights placeholder")
      .attach("file", buildM4aFixture(), {
        filename: "synthetic.m4a",
        contentType: "audio/mp4",
      })
      .expect(201);
    audioIds.push(uploaded.body.id as string);
    return {
      verseId: verse.id as string,
      verseHash: verse.textSha256 as string,
      ruleId: rule.id as string,
      ruleVersionId: firstVersionId(rule),
      audioAssetId: uploaded.body.id as string,
    };
  }

  async function createLesson(
    parentId: string,
    titleAr: string,
    media: {
      verseId: string;
      verseHash: string;
      ruleId: string;
      ruleVersionId?: string;
      audioAssetId: string;
    },
  ) {
    return createItem(
      "LESSON",
      {
        titleAr,
        objectives: ["Read the synthetic explanation"],
        blocks: [
          { id: "b1", type: "EXPLANATION", textAr: "Synthetic explanation" },
          { id: "b2", type: "QURAN_EXAMPLE", exampleId: "e1" },
        ],
        examples: [
          {
            id: "e1",
            verseIds: [media.verseId],
            verseHashes: [media.verseHash],
            audioAssetIds: [media.audioAssetId],
            annotations: [
              {
                id: "a1",
                verseId: media.verseId,
                startCp: 0,
                endCp: 2,
                ruleId: media.ruleId,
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
      parentId,
    );
  }

  async function createContext(options: { publishLesson: boolean }) {
    const stage = await createItem("STAGE", {
      titleAr: "Synthetic stage fixture",
    });
    const topic = await createItem(
      "TOPIC",
      { titleAr: "Synthetic topic fixture" },
      stage.id,
    );
    await approveAndPublish(firstVersionId(stage));
    await approveAndPublish(firstVersionId(topic));
    const media = await createSharedMedia();
    const lesson = await createLesson(
      topic.id,
      "Synthetic published lesson",
      media,
    );
    if (options.publishLesson) {
      await submitAndApprove(firstVersionId(lesson));
      await client()
        .post(`/api/v1/admin/versions/${firstVersionId(lesson)}/publish`)
        .set("authorization", `Bearer ${adminToken}`)
        .expect(201);
    }
    return {
      stage,
      topic,
      lesson,
      rule: { id: media.ruleId, versionId: media.ruleVersionId },
      audioAssetId: media.audioAssetId,
    };
  }
});

function buildBox(type: string, payload: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length + 8, 0);
  header.write(type, 4, 4, "ascii");
  return Buffer.concat([header, payload]);
}

function descriptor(tag: number, payload: Buffer): Buffer {
  const length: number[] = [];
  let remaining = payload.length;
  do {
    length.unshift(remaining & 0x7f);
    remaining >>= 7;
  } while (remaining);
  for (let index = 0; index < length.length - 1; index++) {
    length[index] = (length[index] ?? 0) | 0x80;
  }
  return Buffer.concat([Buffer.from([tag, ...length]), payload]);
}

function buildM4aFixture(): Buffer {
  const ftyp = buildBox("ftyp", Buffer.from("M4A \0\0\0\0isom", "binary"));
  const mvhd = Buffer.alloc(100);
  mvhd.writeUInt32BE(1000, 12);
  mvhd.writeUInt32BE(1000, 16);
  const movieHeader = buildBox("mvhd", mvhd);
  const handler = Buffer.alloc(24);
  handler.write("soun", 8, 4, "ascii");
  const hdlr = buildBox("hdlr", handler);
  const decoderConfig = Buffer.from([
    0x40, 0x15, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0xf4, 0,
  ]);
  const specific = descriptor(0x05, Buffer.from([0x12, 0x08]));
  const es = descriptor(
    0x03,
    Buffer.concat([
      Buffer.from([0, 1, 0]),
      descriptor(0x04, Buffer.concat([decoderConfig, specific])),
    ]),
  );
  const esds = buildBox("esds", Buffer.concat([Buffer.alloc(4), es]));
  const audioEntry = Buffer.alloc(28);
  audioEntry.writeUInt16BE(1, 16);
  const mp4a = buildBox("mp4a", Buffer.concat([audioEntry, esds]));
  const stsd = buildBox(
    "stsd",
    Buffer.concat([Buffer.alloc(4), Buffer.from([0, 0, 0, 1]), mp4a]),
  );
  const stbl = buildBox("stbl", stsd);
  const minf = buildBox("minf", stbl);
  const mdia = buildBox("mdia", Buffer.concat([hdlr, minf]));
  const trak = buildBox("trak", mdia);
  const moov = buildBox("moov", Buffer.concat([movieHeader, trak]));
  return Buffer.concat([
    ftyp,
    moov,
    buildBox("mdat", Buffer.from([1, 2, 3, 4])),
  ]);
}
