import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { DatabaseService } from "../src/database/database.service.js";
import { PasswordHashService } from "../src/auth/password-hash.service.js";
import { SessionTokenService } from "../src/auth/session-token.service.js";
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from "../src/storage/storage.port.js";
import { canonicalJson } from "../src/content/quran-source-import.service.js";

describe("EP-18 content authoring integration", () => {
  let app: INestApplication;
  let database: DatabaseService;
  let storage: StorageAdapter;
  let token: string;
  let adminId: string;
  let topicIdForOtherTests: string;
  const itemIds: string[] = [];
  const sourceIds: string[] = [];
  const audioIds: string[] = [];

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
    const admin = await database.client.user.create({
      data: {
        email: `ep18-admin-${randomUUID()}@qrl.test`,
        passwordHash: await app.get(PasswordHashService).hash("AdminTest123!"),
        roles: { create: { role: "ADMIN" } },
      },
    });
    adminId = admin.id;
    token = (await app.get(SessionTokenService).createSession(admin.id))
      .accessToken;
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
    if (adminId) {
      await database.client.session.deleteMany({ where: { userId: adminId } });
      await database.client.user.deleteMany({ where: { id: adminId } });
    }
    await app?.close();
  });

  it("US-051-AC1 US-051-AC2 US-051-AC4 US-052-AC4 persists ordered Drafts, audit records and D-18 completeness", async () => {
    await request(app.getHttpServer()).get("/api/v1/admin/items").expect(401);
    await request(app.getHttpServer()).get("/api/v1/admin/verses").expect(401);
    await request(app.getHttpServer())
      .get("/api/v1/admin/reciters")
      .expect(401);
    await request(app.getHttpServer()).get("/api/v1/admin/audio").expect(401);
    await request(app.getHttpServer())
      .get(`/api/v1/admin/items/${randomUUID()}/completeness`)
      .expect(401);
    const protectedItemId = randomUUID();
    const protectedVersionId = randomUUID();
    const protectedAudioId = randomUUID();
    await request(app.getHttpServer())
      .post(`/api/v1/admin/items/${protectedItemId}/versions`)
      .expect(401);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/versions/${protectedVersionId}`)
      .send({})
      .expect(401);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/items/${protectedItemId}/temporary-hide`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/api/v1/admin/audio/${protectedAudioId}/access`)
      .expect(401);
    await request(app.getHttpServer())
      .post("/api/v1/admin/items/reorder")
      .send({})
      .expect(401);
    await request(app.getHttpServer())
      .post("/api/v1/admin/verses/import")
      .send({})
      .expect(401);
    await request(app.getHttpServer())
      .post("/api/v1/admin/audio")
      .send({})
      .expect(401);
    const deniedLearner = await database.client.user.create({
      data: {
        email: `ep18-learner-${randomUUID()}@qrl.test`,
        passwordHash: "test-only",
        emailVerifiedAt: new Date(),
        roles: { create: { role: "LEARNER" } },
      },
    });
    try {
      const learnerToken = (
        await app.get(SessionTokenService).createSession(deniedLearner.id)
      ).accessToken;
      await request(app.getHttpServer())
        .post("/api/v1/admin/items")
        .set("authorization", `Bearer ${learnerToken}`)
        .send({
          type: "STAGE",
          position: 0,
          payload: { titleAr: "Synthetic stage" },
        })
        .expect(403);
    } finally {
      await database.client.session.deleteMany({
        where: { userId: deniedLearner.id },
      });
      await database.client.user.delete({ where: { id: deniedLearner.id } });
    }

    const stageResponse = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "STAGE",
        position: 1,
        payload: { titleAr: "Synthetic stage" },
      })
      .expect(201);
    const stageId = stageResponse.body.id as string;
    itemIds.push(stageId);
    expect(stageResponse.body.versions[0].state).toBe("DRAFT");
    const topicResponse = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "TOPIC",
        parentId: stageId,
        position: 2,
        payload: { titleAr: "Synthetic topic" },
      })
      .expect(201);
    const topicId = topicResponse.body.id as string;
    topicIdForOtherTests = topicId;
    itemIds.push(topicId);
    const lessonResponse = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicId,
        position: 4,
        payload: { titleAr: "Synthetic lesson" },
      })
      .expect(201);
    const lessonId = lessonResponse.body.id as string;
    itemIds.push(lessonId);

    const versionId = lessonResponse.body.versions[0].id as string;
    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${token}`)
      .send({
        lockVersion: 1,
        payload: {
          titleAr: "Synthetic lesson",
          objectives: ["Read the practice note"],
        },
      })
      .expect(200);
    expect(updated.body.lockVersion).toBe(2);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/versions/${versionId}`)
      .set("authorization", `Bearer ${token}`)
      .send({ lockVersion: 1, payload: { titleAr: "Stale edit" } })
      .expect(409);
    const reloaded = await request(app.getHttpServer())
      .get(`/api/v1/admin/items/${lessonId}`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(reloaded.body.versions[0].payload.objectives).toEqual([
      "Read the practice note",
    ]);
    const completeness = await request(app.getHttpServer())
      .get(`/api/v1/admin/items/${lessonId}/completeness`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(completeness.body).toMatchObject({
      complete: false,
      missingFields: ["examples.verseIds"],
    });
    const audits = await database.client.auditLog.findMany({
      where: {
        actorId: adminId,
        entityId: { in: [stageId, topicId, lessonId, versionId] },
      },
      select: { action: true },
    });
    expect(audits.map((row) => row.action)).toEqual(
      expect.arrayContaining([
        "content.item.created",
        "content.version.updated",
      ]),
    );
    const nextDraft = await request(app.getHttpServer())
      .post(`/api/v1/admin/items/${lessonId}/versions`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    expect(nextDraft.body).toMatchObject({
      number: 2,
      state: "DRAFT",
      lockVersion: 1,
    });
    const secondStage = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "STAGE",
        position: 0,
        payload: { titleAr: "Second synthetic stage" },
      })
      .expect(201);
    itemIds.push(secondStage.body.id as string);
    await request(app.getHttpServer())
      .post("/api/v1/admin/items/reorder")
      .set("authorization", `Bearer ${token}`)
      .send({
        items: [
          { id: stageId, position: 1 },
          { id: secondStage.body.id, position: 0 },
        ],
      })
      .expect(201);
    const ordered = await request(app.getHttpServer())
      .get("/api/v1/admin/items?type=STAGE")
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(ordered.body.map((item: { id: string }) => item.id)).toEqual([
      secondStage.body.id,
      stageId,
    ]);
  });

  it("US-052-AC1 US-052-AC2 imports exact text and validates verse annotations", async () => {
    const text = "بَت";
    const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
    const sourceData = {
      sourceKey: `synthetic-${randomUUID()}`,
      name: "Synthetic test source",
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
    const imported = await request(app.getHttpServer())
      .post("/api/v1/admin/verses/import")
      .set("authorization", `Bearer ${token}`)
      .send(manifest)
      .expect(201);
    sourceIds.push(imported.body.sourceId as string);
    expect(imported.body).toMatchObject({ verseCount: 1, idempotent: false });
    const repeat = await request(app.getHttpServer())
      .post("/api/v1/admin/verses/import")
      .set("authorization", `Bearer ${token}`)
      .send(manifest)
      .expect(201);
    expect(repeat.body.idempotent).toBe(true);
    const verse = await database.client.quranVerse.findFirstOrThrow({
      where: { sourceId: imported.body.sourceId as string },
    });
    expect(verse.text).toBe(text);
    expect(verse.textSha256).toBe(textSha256);
    const rule = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "TAJWEED_RULE",
        position: 0,
        payload: { nameAr: "Synthetic rule" },
      })
      .expect(201);
    itemIds.push(rule.body.id as string);
    const lesson = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicIdForOtherTests,
        position: 8,
        payload: {
          titleAr: "Synthetic verse reference lesson",
          examples: [
            {
              id: "synthetic-example",
              verseIds: [verse.id],
              verseHashes: [verse.textSha256],
              annotations: [
                {
                  id: "synthetic-annotation",
                  verseId: verse.id,
                  startCp: 0,
                  endCp: 2,
                  ruleId: rule.body.id,
                  explanationAr: "Synthetic annotation explanation",
                },
              ],
            },
          ],
        },
      })
      .expect(201);
    itemIds.push(lesson.body.id as string);
    await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicIdForOtherTests,
        position: 9,
        payload: {
          titleAr: "Invalid combining-mark span",
          examples: [
            {
              id: "invalid-example",
              verseIds: [verse.id],
              verseHashes: [verse.textSha256],
              annotations: [
                {
                  id: "invalid-annotation",
                  verseId: verse.id,
                  startCp: 0,
                  endCp: 1,
                  ruleId: rule.body.id,
                  explanationAr: "This span splits a grapheme",
                },
              ],
            },
          ],
        },
      })
      .expect(400);
    await request(app.getHttpServer())
      .post("/api/v1/admin/verses/import")
      .set("authorization", `Bearer ${token}`)
      .send({ ...manifest, checksum: "0".repeat(64) })
      .expect(400);
    const badText = {
      ...manifest,
      verses: [{ ...manifest.verses[0], text: "changed" }],
    };
    await request(app.getHttpServer())
      .post("/api/v1/admin/verses/import")
      .set("authorization", `Bearer ${token}`)
      .send(badText)
      .expect(400);
  });

  it("rejects typed verse text and hides published content with an audited tombstone revision", async () => {
    await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicIdForOtherTests,
        position: 9,
        payload: { titleAr: "Bad", verseText: "blocked" },
      })
      .expect(400);
    const lesson = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicIdForOtherTests,
        position: 10,
        payload: { titleAr: "Temporary hide fixture" },
      })
      .expect(201);
    const itemId = lesson.body.id as string;
    itemIds.push(itemId);
    const versionId = lesson.body.versions[0].id as string;
    await database.client.contentVersion.update({
      where: { id: versionId },
      data: { state: "PUBLISHED" },
    });
    await database.client.contentItem.update({
      where: { id: itemId },
      data: { publishedVersionId: versionId },
    });
    const hidden = await request(app.getHttpServer())
      .post(`/api/v1/admin/items/${itemId}/temporary-hide`)
      .set("authorization", `Bearer ${token}`)
      .expect(201);
    expect(hidden.body.hiddenAt).toBeTruthy();
    expect(hidden.body.visibilityRevision).toBe(1);
    expect(hidden.body.publishedVersionId).toBe(versionId);
    const audit = await database.client.auditLog.findFirstOrThrow({
      where: { entityId: itemId, action: "content.item.temporarily_hidden" },
    });
    expect(audit.data).toMatchObject({
      visibilityRevision: 1,
      tombstonePending: true,
    });
  });

  it("US-052-AC3 stores immutable private AAC-LC M4A metadata and rejects unsupported media", async () => {
    const reciter = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "RECITER",
        position: 0,
        payload: { nameAr: "Synthetic reciter fixture" },
      })
      .expect(201);
    const reciterId = (
      await database.client.reciter.findUniqueOrThrow({
        where: { contentItemId: reciter.body.id },
      })
    ).id;
    itemIds.push(reciter.body.id as string);
    const fixture = buildM4aFixture();
    const uploaded = await request(app.getHttpServer())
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
    expect(uploaded.body).toMatchObject({
      bytes: fixture.length,
      durationMs: 1000,
      mime: "audio/mp4",
      provenanceType: "HUMAN_RECORDING",
    });
    const lesson = await request(app.getHttpServer())
      .post("/api/v1/admin/items")
      .set("authorization", `Bearer ${token}`)
      .send({
        type: "LESSON",
        parentId: topicIdForOtherTests,
        position: 11,
        payload: {
          titleAr: "Synthetic audio and resource association",
          audioAssetIds: [uploaded.body.id],
          resources: [
            {
              labelAr: "Synthetic reference",
              url: "https://example.com/resource",
              rightsStatus: "test fixture",
            },
          ],
        },
      })
      .expect(201);
    itemIds.push(lesson.body.id as string);
    const persistedLesson = await request(app.getHttpServer())
      .get(`/api/v1/admin/items/${lesson.body.id}`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(persistedLesson.body.versions[0].payload).toMatchObject({
      audioAssetIds: [uploaded.body.id],
      resources: [
        { labelAr: "Synthetic reference", rightsStatus: "test fixture" },
      ],
    });
    const signed = await request(app.getHttpServer())
      .get(`/api/v1/admin/audio/${uploaded.body.id}/access`)
      .set("authorization", `Bearer ${token}`)
      .expect(200);
    expect(signed.body.url).toContain("X-Amz-Signature");
    await request(app.getHttpServer())
      .post("/api/v1/admin/audio")
      .set("authorization", `Bearer ${token}`)
      .field("reciterId", reciterId)
      .field("source", "Synthetic E2E fixture")
      .field("rightsRef", "test-only rights placeholder")
      .attach("file", Buffer.from("not audio"), {
        filename: "bad.m4a",
        contentType: "audio/mp4",
      })
      .expect(400);
  });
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
