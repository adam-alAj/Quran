import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { DatabaseService } from "../src/database/database.service.js";
import { PasswordHashService } from "../src/auth/password-hash.service.js";
import { SessionTokenService } from "../src/auth/session-token.service.js";
import { ContentService } from "../src/content/content.service.js";
import { RoleAssignmentService } from "../src/users/role-assignment.service.js";
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from "../src/storage/storage.port.js";
import { canonicalJson } from "../src/content/quran-source-import.service.js";

let nextPosition = 100_000 + Math.floor(Math.random() * 100_000);
function uniquePosition(): number {
  nextPosition += 1;
  return nextPosition;
}

describe("EP-19 content review and approval workflow", () => {
  let app: INestApplication;
  let database: DatabaseService;
  let storage: StorageAdapter;
  let content: ContentService;
  let roles: RoleAssignmentService;
  let token: string;
  let adminId: string;
  let topicId: string;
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
    content = app.get(ContentService);
    roles = app.get(RoleAssignmentService);
    const admin = await database.client.user.create({
      data: {
        email: `ep19-admin-${randomUUID()}@qrl.test`,
        passwordHash: await app.get(PasswordHashService).hash("AdminTest123!"),
        roles: { create: { role: "ADMIN" } },
      },
    });
    adminId = admin.id;
    userIds.push(admin.id);
    token = (await app.get(SessionTokenService).createSession(admin.id))
      .accessToken;

    const stage = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "STAGE",
        position: uniquePosition(),
        payload: { titleAr: "Synthetic workflow stage" },
      })
      .expect(201);
    itemIds.push(stage.body.id as string);
    const topic = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "TOPIC",
        parentId: stage.body.id,
        position: uniquePosition(),
        payload: { titleAr: "Synthetic workflow topic" },
      })
      .expect(201);
    topicId = topic.body.id as string;
    itemIds.push(topicId);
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

  it("US-055-AC1 US-054-AC4 denies unauthenticated and LEARNER access to lifecycle endpoints", async () => {
    const http = request(app.getHttpServer());
    const versionId = randomUUID();
    await http.get("/api/v1/admin/review-queue").expect(401);
    await http.get(`/api/v1/admin/versions/${versionId}`).expect(401);
    await http.post(`/api/v1/admin/versions/${versionId}/submit`).expect(401);
    await http
      .post(`/api/v1/admin/versions/${versionId}/approve`)
      .send({})
      .expect(401);
    await http
      .post(`/api/v1/admin/versions/${versionId}/reject`)
      .send({ comment: "Synthetic rejection" })
      .expect(401);

    const learner = await database.client.user.create({
      data: {
        email: `ep19-learner-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        roles: { create: { role: "LEARNER" } },
      },
    });
    userIds.push(learner.id);
    const learnerToken = (
      await app.get(SessionTokenService).createSession(learner.id)
    ).accessToken;
    await http
      .get("/api/v1/admin/review-queue")
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(403);
    await http
      .post(`/api/v1/admin/versions/${versionId}/approve`)
      .set("authorization", `Bearer ${learnerToken}`)
      .send({})
      .expect(403);
    await http
      .post(`/api/v1/admin/versions/${versionId}/reject`)
      .set("authorization", `Bearer ${learnerToken}`)
      .send({ comment: "Synthetic rejection" })
      .expect(403);
    await http
      .get(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${learnerToken}`)
      .expect(403);
  });

  it("US-053-AC2 US-052-AC4 blocks submission and identifies missing D-18 fields", async () => {
    const lesson = await createLesson({
      titleAr: "Synthetic incomplete lesson",
    });
    const versionId = lesson.versions[0].id as string;
    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${token}`)
      .expect(400);
    expect(response.body.code).toBe("CONTENT_INCOMPLETE");
    expect(response.body.fields.missingFields).toContain("examples.verseIds");
    await request(app.getHttpServer())
      .get(`/api/v1/admin/items/${lesson.id}`)
      .set("authorization", `Bearer ${token}`)
      .expect(200)
      .then((item) => expect(item.body.versions[0].state).toBe("DRAFT"));
  });

  it("US-053-AC1 US-054-AC1 US-054-AC2 US-055-AC2 US-055-AC3 runs submit, review and approve", async () => {
    const http = request(app.getHttpServer());
    const complete = await createCompleteLesson();
    const versionId = complete.versionId;

    const submitted = await http
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    expect(submitted.body.state).toBe("UNDER_REVIEW");
    const submittedRecord = await database.client.reviewRecord.findFirstOrThrow(
      {
        where: { versionId, decision: "SUBMITTED" },
      },
    );
    expect(submittedRecord.actorId).toBe(adminId);
    expect(submittedRecord.contentHash).toBe(submitted.body.contentHash);

    const queue = await http
      .get("/api/v1/admin/review-queue")
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(
      queue.body.some((entry: { id: string }) => entry.id === versionId),
    ).toBe(true);

    const detail = await http
      .get(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(detail.body.version.state).toBe("UNDER_REVIEW");
    expect(detail.body.version.payload.blocks[0]).toMatchObject({
      type: "EXPLANATION",
      textAr: "Synthetic explanation",
    });
    expect(detail.body.references.verses[0]).toMatchObject({
      text: "بَت",
      surahNameAr: "سورة تجريبية",
    });
    expect(detail.body.references.rules[0].nameAr).toBe("Synthetic rule");
    expect(detail.body.references.audio[0].signedUrl).toContain(
      "X-Amz-Signature",
    );
    expect(detail.body.version.payload.resources[0]).toMatchObject({
      labelAr: "Synthetic reference",
      url: "https://example.com/reference",
    });

    const approved = await http
      .post(`/api/v1/admin/versions/${versionId}/approve`)
      .set("authorization", `Bearer ${token}`)
      .send({ comment: "Synthetic approval comment" })
      .expect(201);
    expect(approved.body.state).toBe("APPROVED");
    expect(approved.body.reviewRecord.decision).toBe("APPROVED");
    expect(approved.body.reviewRecord.actorId).toBe(adminId);
    expect(approved.body.reviewRecord.comment).toBe(
      "Synthetic approval comment",
    );
    expect(approved.body.reviewRecord.contentHash).toBe(
      approved.body.contentHash,
    );
    expect(approved.body.reviewRecord.at).toBeTruthy();
    const audit = await database.client.auditLog.findFirstOrThrow({
      where: { entityId: versionId, action: "content.version.approved" },
    });
    expect(audit.actorId).toBe(adminId);
    expect(audit.data).toMatchObject({
      contentHash: approved.body.contentHash,
      state: "APPROVED",
    });

    await http
      .post(`/api/v1/admin/versions/${versionId}/approve`)
      .set("authorization", `Bearer ${token}`)
      .send({})
      .expect(409);
    await http
      .post(`/api/v1/admin/versions/${versionId}/reject`)
      .set("authorization", `Bearer ${token}`)
      .send({ comment: "Invalid after approval" })
      .expect(409);
    await http
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${token}`)
      .expect(409);

    await expect(
      content.updateDraftVersion(
        { userId: adminId, sessionId: randomUUID(), roles: ["ADMIN"] },
        versionId,
        {
          lockVersion: approved.body.lockVersion as number,
          payload: { titleAr: "Must not overwrite approved" },
        },
      ),
    ).rejects.toThrow();
    await expect(
      database.client.contentVersion.update({
        where: { id: versionId },
        data: { payload: { titleAr: "Direct write rejected" } },
      }),
    ).rejects.toThrow();
    const frozen = await database.client.contentVersion.findUniqueOrThrow({
      where: { id: versionId },
    });
    expect(frozen.state).toBe("APPROVED");
    expect((frozen.payload as { titleAr: string }).titleAr).toBe(
      "Synthetic complete lesson",
    );
    const reviewRow = await database.client.reviewRecord.findFirstOrThrow({
      where: { versionId },
    });
    await expect(
      database.client.reviewRecord.update({
        where: { id: reviewRow.id },
        data: { comment: "Tamper attempt" },
      }),
    ).rejects.toThrow();
    await expect(
      database.client.reviewRecord.delete({ where: { id: reviewRow.id } }),
    ).rejects.toThrow();

    await database.client.contentItem.update({
      where: { id: complete.itemId },
      data: { publishedVersionId: versionId },
    });
    const nextDraft = await http
      .post(`/api/v1/admin/items/${complete.itemId}/versions`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    await http
      .patch(`/api/v1/admin/versions/${nextDraft.body.id}`)
      .set("authorization", `Bearer ${token}`)
      .send({
        lockVersion: nextDraft.body.lockVersion,
        payload: {
          ...(nextDraft.body.payload as Record<string, unknown>),
          titleAr: "Synthetic revised lesson",
        },
      })
      .expect(200);
    await http
      .post(`/api/v1/admin/versions/${nextDraft.body.id}/submit`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    const diffDetail = await http
      .get(`/api/v1/admin/versions/${nextDraft.body.id}`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(diffDetail.body.publishedVersion.id).toBe(versionId);
    expect(diffDetail.body.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: "titleAr",
          kind: "changed",
          before: "Synthetic complete lesson",
          after: "Synthetic revised lesson",
        }),
      ]),
    );

    const tempAdmin = await database.client.user.create({
      data: {
        email: `ep19-temp-admin-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        roles: { create: { role: "ADMIN" } },
      },
    });
    userIds.push(tempAdmin.id);
    const tempToken = (
      await app.get(SessionTokenService).createSession(tempAdmin.id)
    ).accessToken;
    await http
      .get("/api/v1/admin/review-queue")
      .set("authorization", `Bearer ${tempToken}`)
      .expect(200);
    await roles.assign({
      actorId: adminId,
      userId: tempAdmin.id,
      role: "ADMIN",
      operation: "remove",
    });
    await http
      .get("/api/v1/admin/review-queue")
      .set("authorization", `Bearer ${tempToken}`)
      .expect(403);
  });

  it("US-054-AC3 rejects with a recorded comment and returns the version to Draft", async () => {
    const http = request(app.getHttpServer());
    const complete = await createCompleteLesson();
    const versionId = complete.versionId;
    await http
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    await http
      .post(`/api/v1/admin/versions/${versionId}/reject`)
      .set("authorization", `Bearer ${token}`)
      .send({ comment: "   " })
      .expect(400);
    const rejected = await http
      .post(`/api/v1/admin/versions/${versionId}/reject`)
      .set("authorization", `Bearer ${token}`)
      .send({ comment: "Synthetic correction needed" })
      .expect(201);
    expect(rejected.body.state).toBe("DRAFT");
    expect(rejected.body.reviewRecord.decision).toBe("REJECTED");
    expect(rejected.body.reviewRecord.comment).toBe(
      "Synthetic correction needed",
    );
    expect(rejected.body.reviewRecord.actorId).toBe(adminId);
    expect(rejected.body.reviewRecord.at).toBeTruthy();
    const detail = await http
      .get(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(detail.body.reviewRecords).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          decision: "REJECTED",
          comment: "Synthetic correction needed",
          actor: expect.objectContaining({ id: adminId }),
        }),
      ]),
    );
    const edited = await http
      .patch(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${token}`)
      .send({
        lockVersion: rejected.body.lockVersion,
        payload: {
          ...(detail.body.version.payload as Record<string, unknown>),
          titleAr: "Synthetic corrected lesson",
        },
      })
      .expect(200);
    expect(edited.body.payload.titleAr).toBe("Synthetic corrected lesson");
  });

  it("allows exactly one of two simultaneous decisions to win", async () => {
    const http = request(app.getHttpServer());
    const complete = await createCompleteLesson();
    const versionId = complete.versionId;
    await http
      .post(`/api/v1/admin/versions/${versionId}/submit`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    const [first, second] = await Promise.all([
      http
        .post(`/api/v1/admin/versions/${versionId}/approve`)
        .set("authorization", `Bearer ${token}`)
        .send({ comment: "First decision" }),
      http
        .post(`/api/v1/admin/versions/${versionId}/reject`)
        .set("authorization", `Bearer ${token}`)
        .send({ comment: "Second decision" }),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const decisions = await database.client.reviewRecord.findMany({
      where: {
        versionId,
        decision: { in: ["APPROVED", "REJECTED"] },
      },
    });
    expect(decisions).toHaveLength(1);
  });

  async function createLesson(payload: Record<string, unknown>) {
    const response = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicId,
        position: uniquePosition(),
        payload,
      })
      .expect(201);
    itemIds.push(response.body.id as string);
    return response.body as {
      id: string;
      versions: [{ id: string; payload: Record<string, unknown> }];
    };
  }

  async function createCompleteLesson() {
    const http = request(app.getHttpServer());
    const text = "بَت";
    const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
    const sourceData = {
      sourceKey: `synthetic-review-${randomUUID()}`,
      name: "Synthetic review source",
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
    const imported = await http
      .post("/api/v1/admin/verses/import")
      .set("authorization", `Bearer ${token}`)
      .send(manifest)
      .expect(201);
    sourceIds.push(imported.body.sourceId as string);
    const verse = await database.client.quranVerse.findFirstOrThrow({
      where: { sourceId: imported.body.sourceId as string },
    });
    const rule = await http
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "TAJWEED_RULE",
        position: uniquePosition(),
        payload: { nameAr: "Synthetic rule" },
      })
      .expect(201);
    itemIds.push(rule.body.id as string);
    const reciter = await http
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "RECITER",
        position: uniquePosition(),
        payload: { nameAr: "Synthetic reciter fixture" },
      })
      .expect(201);
    itemIds.push(reciter.body.id as string);
    const reciterId = (
      await database.client.reciter.findUniqueOrThrow({
        where: { contentItemId: reciter.body.id },
      })
    ).id;
    const fixture = buildM4aFixture();
    const uploaded = await http
      .post("/api/v1/admin/audio")
      .set("authorization", `Bearer ${token}`)
      .field("reciterId", reciterId)
      .field("source", "Synthetic E2E fixture")
      .field("rightsRef", "test-only rights placeholder")
      .attach("file", fixture, {
        filename: "synthetic.m4a",
        contentType: "audio/mp4",
      })
      .expect(201);
    audioIds.push(uploaded.body.id as string);
    const lesson = await createLesson({
      titleAr: "Synthetic complete lesson",
      objectives: ["Read the synthetic explanation"],
      blocks: [
        { id: "b1", type: "EXPLANATION", textAr: "Synthetic explanation" },
        { id: "b2", type: "QURAN_EXAMPLE", exampleId: "e1" },
      ],
      examples: [
        {
          id: "e1",
          verseIds: [verse.id],
          verseHashes: [verse.textSha256],
          audioAssetIds: [uploaded.body.id],
          annotations: [
            {
              id: "a1",
              verseId: verse.id,
              startCp: 0,
              endCp: 2,
              ruleId: rule.body.id,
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
    });
    return {
      itemId: lesson.id,
      versionId: lesson.versions[0].id,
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
