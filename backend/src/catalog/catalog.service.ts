import { createHash } from "node:crypto";
import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";
import { AudioService } from "../content/audio.service.js";
import { collectPayloadReferences } from "../publication/publish-checks.js";

type JsonObject = Record<string, unknown>;

const PUBLISHED_VISIBLE: Prisma.ContentItemWhereInput = {
  hiddenAt: null,
  publishedVersionId: { not: null },
  publishedVersion: { is: { state: "PUBLISHED" } },
};

@Injectable()
export class CatalogService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audio: AudioService,
  ) {}

  async curriculum() {
    const stages = await this.database.client.contentItem.findMany({
      where: { type: "STAGE", ...PUBLISHED_VISIBLE },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: { publishedVersion: true },
    });
    const stageIds = stages.map((stage) => stage.id);
    const topics = stageIds.length
      ? await this.database.client.contentItem.findMany({
          where: {
            type: "TOPIC",
            parentId: { in: stageIds },
            ...PUBLISHED_VISIBLE,
          },
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          include: { publishedVersion: true },
        })
      : [];
    const topicIds = topics.map((topic) => topic.id);
    const lessonCounts = topicIds.length
      ? await this.database.client.contentItem.groupBy({
          by: ["parentId"],
          where: {
            type: "LESSON",
            parentId: { in: topicIds },
            ...PUBLISHED_VISIBLE,
          },
          _count: { _all: true },
        })
      : [];
    const countByTopic = new Map(
      lessonCounts.map((entry) => [entry.parentId, entry._count._all]),
    );

    return withVersion({
      stages: stages.map((stage) => ({
        id: stage.id,
        type: stage.type,
        position: stage.position,
        versionId: stage.publishedVersionId,
        versionNumber: stage.publishedVersion?.number ?? null,
        titleAr: stringField(stage.publishedVersion?.payload, "titleAr"),
        topics: topics
          .filter((topic) => topic.parentId === stage.id)
          .map((topic) => ({
            id: topic.id,
            type: topic.type,
            position: topic.position,
            versionId: topic.publishedVersionId,
            versionNumber: topic.publishedVersion?.number ?? null,
            titleAr: stringField(topic.publishedVersion?.payload, "titleAr"),
            lessonCount: countByTopic.get(topic.id) ?? 0,
          })),
      })),
    });
  }

  async topicLessons(topicId: string) {
    const topic = await this.database.client.contentItem.findFirst({
      where: { id: topicId, type: "TOPIC", ...PUBLISHED_VISIBLE },
      include: {
        publishedVersion: true,
        parent: { include: { publishedVersion: true } },
      },
    });
    const stage = topic?.parent;
    if (
      !topic ||
      !stage ||
      stage.type !== "STAGE" ||
      stage.parentId !== null ||
      stage.hiddenAt !== null ||
      !stage.publishedVersionId ||
      stage.publishedVersion?.state !== "PUBLISHED"
    ) {
      throw catalogNotFound("Topic was not found.");
    }
    const lessons = await this.database.client.contentItem.findMany({
      where: { type: "LESSON", parentId: topic.id, ...PUBLISHED_VISIBLE },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: { publishedVersion: true },
    });
    return withVersion({
      topic: {
        id: topic.id,
        type: topic.type,
        position: topic.position,
        versionId: topic.publishedVersionId,
        titleAr: stringField(topic.publishedVersion?.payload, "titleAr"),
        stage: {
          id: stage.id,
          versionId: stage.publishedVersionId,
          titleAr: stringField(stage.publishedVersion?.payload, "titleAr"),
        },
      },
      lessons: lessons.map((lesson) => ({
        id: lesson.id,
        type: lesson.type,
        position: lesson.position,
        versionId: lesson.publishedVersionId,
        versionNumber: lesson.publishedVersion?.number ?? null,
        titleAr: stringField(lesson.publishedVersion?.payload, "titleAr"),
        objectives: stringArray(
          (lesson.publishedVersion?.payload as JsonObject | undefined)
            ?.objectives,
        ),
      })),
    });
  }

  async lessonDetail(lessonId: string) {
    const lesson = await this.database.client.contentItem.findFirst({
      where: { id: lessonId, type: "LESSON", ...PUBLISHED_VISIBLE },
      include: {
        publishedVersion: true,
        parent: {
          include: {
            publishedVersion: true,
            parent: { include: { publishedVersion: true } },
          },
        },
      },
    });
    const topic = lesson?.parent;
    const stage = topic?.parent;
    if (
      !lesson ||
      !lesson.publishedVersion ||
      !topic ||
      topic.type !== "TOPIC" ||
      topic.hiddenAt !== null ||
      !topic.publishedVersionId ||
      topic.publishedVersion?.state !== "PUBLISHED" ||
      !stage ||
      stage.type !== "STAGE" ||
      stage.parentId !== null ||
      stage.hiddenAt !== null ||
      !stage.publishedVersionId ||
      stage.publishedVersion?.state !== "PUBLISHED"
    ) {
      throw catalogNotFound("Lesson was not found.");
    }

    const payload = (lesson.publishedVersion.payload ?? {}) as JsonObject;
    const references = collectPayloadReferences(payload);

    const [verses, ruleItems, audioAssets] = await Promise.all([
      references.verseIds.length
        ? this.database.client.quranVerse.findMany({
            where: { id: { in: references.verseIds } },
            select: {
              id: true,
              surahNo: true,
              surahNameAr: true,
              ayahNo: true,
              text: true,
              textSha256: true,
            },
          })
        : Promise.resolve([]),
      references.annotationRuleIds.length
        ? this.database.client.contentItem.findMany({
            where: {
              id: { in: references.annotationRuleIds },
              type: "TAJWEED_RULE",
              ...PUBLISHED_VISIBLE,
            },
            include: { publishedVersion: true },
          })
        : Promise.resolve([]),
      references.audioAssetIds.length
        ? this.database.client.audioAsset.findMany({
            where: {
              id: { in: references.audioAssetIds },
              withdrawnAt: null,
            },
            include: {
              reciter: {
                include: {
                  contentItem: { include: { publishedVersion: true } },
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const verseById = new Map(verses.map((verse) => [verse.id, verse]));
    const ruleNameById = new Map<string, string>();
    for (const rule of ruleItems) {
      ruleNameById.set(
        rule.id,
        stringField(rule.publishedVersion?.payload, "nameAr"),
      );
    }
    const audioById = new Map(audioAssets.map((asset) => [asset.id, asset]));

    const audioMetadata = audioAssets.map((asset) => {
      const reciterItem = asset.reciter.contentItem;
      const reciterVisible =
        reciterItem.hiddenAt === null &&
        reciterItem.publishedVersionId !== null &&
        reciterItem.publishedVersion?.state === "PUBLISHED";
      return {
        id: asset.id,
        bytes: asset.bytes,
        durationMs: asset.durationMs,
        mime: asset.mime,
        sha256: asset.sha256,
        provenanceType: asset.provenanceType,
        reciterNameAr: reciterVisible
          ? stringField(reciterItem.publishedVersion?.payload, "nameAr")
          : null,
      };
    });
    const audio = await Promise.all(
      audioAssets.map(async (asset, index) => {
        let signedUrl: string | null;
        try {
          signedUrl = (await this.audio.signedReadUrl(asset.id)).url;
        } catch {
          signedUrl = null;
        }
        return { ...audioMetadata[index], signedUrl };
      }),
    );

    const examples = Array.isArray(payload.examples)
      ? payload.examples.flatMap((example) => {
          if (
            !example ||
            typeof example !== "object" ||
            Array.isArray(example)
          ) {
            return [];
          }
          const record = example as JsonObject;
          const verseIds = Array.isArray(record.verseIds)
            ? record.verseIds.filter(
                (id): id is string =>
                  typeof id === "string" && verseById.has(id),
              )
            : [];
          const verseHashes = Array.isArray(record.verseHashes)
            ? record.verseHashes.filter(
                (hash): hash is string => typeof hash === "string",
              )
            : [];
          const audioAssetIds = Array.isArray(record.audioAssetIds)
            ? record.audioAssetIds.filter(
                (id): id is string =>
                  typeof id === "string" && audioById.has(id),
              )
            : [];
          const annotations = Array.isArray(record.annotations)
            ? record.annotations.flatMap((annotation) => {
                if (
                  !annotation ||
                  typeof annotation !== "object" ||
                  Array.isArray(annotation)
                ) {
                  return [];
                }
                const value = annotation as JsonObject;
                const ruleId =
                  typeof value.ruleId === "string" ? value.ruleId : "";
                const verseId =
                  typeof value.verseId === "string" ? value.verseId : "";
                const ruleNameAr = ruleNameById.get(ruleId);
                if (!ruleNameAr || !verseById.has(verseId)) return [];
                return [
                  {
                    id: typeof value.id === "string" ? value.id : undefined,
                    verseId,
                    startCp:
                      typeof value.startCp === "number" ? value.startCp : null,
                    endCp: typeof value.endCp === "number" ? value.endCp : null,
                    ruleId,
                    ruleNameAr,
                    explanationAr:
                      typeof value.explanationAr === "string"
                        ? value.explanationAr
                        : "",
                  },
                ];
              })
            : [];
          return [
            {
              id: typeof record.id === "string" ? record.id : null,
              verseIds,
              verseHashes,
              audioAssetIds,
              annotations,
            },
          ];
        })
      : [];

    const resources = Array.isArray(payload.resources)
      ? payload.resources.flatMap((resource) => {
          if (
            !resource ||
            typeof resource !== "object" ||
            Array.isArray(resource)
          ) {
            return [];
          }
          const record = resource as JsonObject;
          return [
            {
              id: typeof record.id === "string" ? record.id : null,
              labelAr: stringField(record, "labelAr"),
              url: stringField(record, "url"),
            },
          ];
        })
      : [];

    const lessonBody = {
      id: lesson.id,
      type: lesson.type,
      parentId: lesson.parentId,
      position: lesson.position,
      versionId: lesson.publishedVersion.id,
      versionNumber: lesson.publishedVersion.number,
      contentHash: lesson.publishedVersion.contentHash,
      titleAr: stringField(payload, "titleAr"),
      objectives: stringArray(payload.objectives),
      blocks: Array.isArray(payload.blocks) ? payload.blocks : [],
      examples,
      resources,
      verses: verses.map((verse) => ({
        id: verse.id,
        surahNo: verse.surahNo,
        surahNameAr: verse.surahNameAr,
        ayahNo: verse.ayahNo,
        text: verse.text,
        textSha256: verse.textSha256,
      })),
      rules: [...ruleNameById.entries()].map(([id, nameAr]) => ({
        id,
        nameAr,
      })),
      audio: audioMetadata,
    };
    // Signed URLs expire, so the catalog version and ETag cover stable metadata only.
    const version = createHash("sha256")
      .update(JSON.stringify({ lesson: lessonBody }), "utf8")
      .digest("hex");
    return {
      version,
      lesson: { ...lessonBody, audio },
    };
  }

  async disclaimer() {
    const disclaimerItem = await this.database.client.contentItem.findFirst({
      where: { type: "DISCLAIMER", ...PUBLISHED_VISIBLE },
      orderBy: { updatedAt: "desc" },
      include: { publishedVersion: true },
    });
    if (!disclaimerItem || !disclaimerItem.publishedVersion) {
      throw catalogNotFound("Disclaimer was not found.");
    }
    return withVersion({
      id: disclaimerItem.id,
      versionId: disclaimerItem.publishedVersion.id,
      versionNumber: disclaimerItem.publishedVersion.number,
      textAr: stringField(disclaimerItem.publishedVersion.payload, "textAr"),
    });
  }
}

function catalogNotFound(message: string): NotFoundException {
  return new NotFoundException({
    code: "CATALOG_NOT_FOUND",
    message,
  });
}

function withVersion<T extends Record<string, unknown>>(body: T) {
  const version = createHash("sha256")
    .update(JSON.stringify(body), "utf8")
    .digest("hex");
  return { version, ...body };
}

function stringField(value: unknown, key: string): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const field = (value as JsonObject)[key];
  return typeof field === "string" ? field : "";
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}
