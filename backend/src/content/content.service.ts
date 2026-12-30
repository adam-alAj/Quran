import { createHash, randomUUID } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import type {
  CreateContentItemDto,
  ReorderContentItemsDto,
  UpdateDraftVersionDto,
} from "./content.dto.js";
import { graphemeCodePointBoundaries } from "./highlight-contract.js";

const CONTENT_TYPES = new Set([
  "STAGE",
  "TOPIC",
  "LESSON",
  "TAJWEED_RULE",
  "DICTIONARY_ENTRY",
  "DISCLAIMER",
  "RECITER",
]);
const FORBIDDEN_VERSE_TEXT_KEYS = new Set([
  "versetext",
  "ayahtext",
  "qurantext",
  "qur'anictext",
]);

type JsonObject = Record<string, unknown>;

@Injectable()
export class ContentService {
  constructor(private readonly database: DatabaseService) {}

  async list(input: {
    type?: string;
    parentId?: string;
    includeHidden?: boolean;
  }) {
    if (input.type && !CONTENT_TYPES.has(input.type)) {
      throw new BadRequestException("Unsupported content item type.");
    }
    return this.database.client.contentItem.findMany({
      where: {
        ...(input.type ? { type: input.type as never } : {}),
        ...(input.parentId ? { parentId: input.parentId } : {}),
        ...(input.includeHidden === false ? { hiddenAt: null } : {}),
      },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      take: 100,
      include: {
        versions: { orderBy: { number: "desc" }, take: 1 },
        reciter: true,
      },
    });
  }

  async get(itemId: string) {
    const item = await this.database.client.contentItem.findUnique({
      where: { id: itemId },
      include: {
        versions: { orderBy: { number: "desc" } },
        reciter: true,
        children: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
      },
    });
    if (!item) throw new NotFoundException("Content item was not found.");
    return item;
  }

  async create(user: AuthenticatedUser, input: CreateContentItemDto) {
    this.assertPayload(input.type, input.payload);
    await this.assertParent(input.type, input.parentId);
    const contentHash = await this.contentHash(input.payload);
    const itemId = randomUUID();
    const versionId = randomUUID();
    return this.database.client.$transaction(async (tx) => {
      const positionTaken = await tx.contentItem.findFirst({
        where: {
          type: input.type,
          parentId: input.parentId ?? null,
          position: input.position,
        },
        select: { id: true },
      });
      if (positionTaken) {
        throw new ConflictException(
          "This sequence position is already in use for the parent.",
        );
      }
      const item = await tx.contentItem.create({
        data: {
          id: itemId,
          type: input.type,
          parentId: input.parentId ?? null,
          position: input.position,
        },
      });
      const version = await tx.contentVersion.create({
        data: {
          id: versionId,
          itemId,
          number: 1,
          state: "DRAFT",
          payload: input.payload as Prisma.InputJsonValue,
          contentHash,
          authorId: user.userId,
        },
      });
      if (input.type === "RECITER") {
        const nameAr = this.requiredString(input.payload, "nameAr");
        await tx.reciter.create({ data: { contentItemId: itemId, nameAr } });
      }
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.item.created",
          entityType: "content_item",
          entityId: itemId,
          data: { type: input.type, versionId, version: 1 },
        },
      });
      return { ...item, versions: [version] };
    });
  }

  async createDraftVersion(user: AuthenticatedUser, itemId: string) {
    const item = await this.database.client.contentItem.findUnique({
      where: { id: itemId },
      include: { versions: { orderBy: { number: "desc" }, take: 1 } },
    });
    if (!item) throw new NotFoundException("Content item was not found.");
    const prior = item.versions[0];
    const payload = prior?.payload as JsonObject | undefined;
    if (!payload) throw new ConflictException("Content item has no version.");
    this.assertPayload(item.type, payload);
    const number = (prior?.number ?? 0) + 1;
    const contentHash = await this.contentHash(payload);
    return this.database.client.$transaction(async (tx) => {
      const version = await tx.contentVersion.create({
        data: {
          itemId,
          number,
          payload: payload as Prisma.InputJsonValue,
          contentHash,
          authorId: user.userId,
          state: "DRAFT",
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.version.draft_created",
          entityType: "content_version",
          entityId: version.id,
          data: { itemId, number },
        },
      });
      return version;
    });
  }

  async updateDraftVersion(
    user: AuthenticatedUser,
    versionId: string,
    input: UpdateDraftVersionDto,
  ) {
    const version = await this.database.client.contentVersion.findUnique({
      where: { id: versionId },
      include: { item: true },
    });
    if (!version) throw new NotFoundException("Content version was not found.");
    if (version.state !== "DRAFT") {
      throw new ConflictException("Only a Draft version can be edited.");
    }
    if (version.lockVersion !== input.lockVersion) {
      throw new ConflictException("Content version has changed; reload it.");
    }
    this.assertPayload(version.item.type, input.payload);
    await this.assertPayloadReferences(input.payload);
    const contentHash = await this.contentHash(input.payload);
    return this.database.client.$transaction(async (tx) => {
      const update = await tx.contentVersion.updateMany({
        where: {
          id: versionId,
          state: "DRAFT",
          lockVersion: input.lockVersion,
        },
        data: {
          payload: input.payload as Prisma.InputJsonValue,
          contentHash,
          lockVersion: { increment: 1 },
          authorId: user.userId,
        },
      });
      if (update.count !== 1) {
        throw new ConflictException("Content version has changed; reload it.");
      }
      if (version.item.type === "RECITER") {
        await tx.reciter.update({
          where: { contentItemId: version.itemId },
          data: { nameAr: this.requiredString(input.payload, "nameAr") },
        });
      }
      const updated = await tx.contentVersion.findUniqueOrThrow({
        where: { id: versionId },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.version.updated",
          entityType: "content_version",
          entityId: versionId,
          data: { itemId: version.itemId, lockVersion: updated.lockVersion },
        },
      });
      return updated;
    });
  }

  async reorder(user: AuthenticatedUser, input: ReorderContentItemsDto) {
    const ids = input.items.map((item) => item.id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException("A content item may appear only once.");
    }
    const items = await this.database.client.contentItem.findMany({
      where: { id: { in: ids } },
    });
    if (items.length !== ids.length) {
      throw new NotFoundException("One or more content items were not found.");
    }
    if (items.some((item) => item.parentId !== (input.parentId ?? null))) {
      throw new ConflictException(
        "Reorder items must share the requested parent.",
      );
    }
    const itemType = items[0]?.type;
    if (!itemType) {
      throw new NotFoundException("One or more content items were not found.");
    }
    if (items.some((item) => item.type !== itemType)) {
      throw new ConflictException(
        "Reorder items must share the same content type.",
      );
    }
    const positions = input.items.map((item) => item.position);
    if (new Set(positions).size !== positions.length) {
      throw new BadRequestException(
        "Each sibling item must have a distinct sequence position.",
      );
    }
    const siblings = await this.database.client.contentItem.findMany({
      where: { type: itemType, parentId: input.parentId ?? null },
      select: { id: true },
    });
    if (
      siblings.length !== ids.length ||
      siblings.some((sibling) => !ids.includes(sibling.id)) ||
      positions.some((position) => position >= siblings.length)
    ) {
      throw new ConflictException(
        "Reorder must include every sibling and assign contiguous positions.",
      );
    }
    return this.database.client.$transaction(async (tx) => {
      for (const item of input.items) {
        await tx.contentItem.update({
          where: { id: item.id },
          data: { position: item.position },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.userId,
            action: "content.item.reordered",
            entityType: "content_item",
            entityId: item.id,
            data: { position: item.position, parentId: input.parentId ?? null },
          },
        });
      }
      return tx.contentItem.findMany({
        where: { id: { in: ids } },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      });
    });
  }

  async temporarilyHide(user: AuthenticatedUser, itemId: string) {
    return this.database.client.$transaction(async (tx) => {
      const item = await tx.contentItem.findUnique({ where: { id: itemId } });
      if (!item) throw new NotFoundException("Content item was not found.");
      if (!item.publishedVersionId) {
        throw new ConflictException("Only published content can be hidden.");
      }
      if (item.hiddenAt) return item;
      const updated = await tx.contentItem.update({
        where: { id: itemId },
        data: {
          hiddenAt: new Date(),
          hiddenById: user.userId,
          visibilityRevision: { increment: 1 },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.item.temporarily_hidden",
          entityType: "content_item",
          entityId: itemId,
          data: {
            publishedVersionId: item.publishedVersionId,
            visibilityRevision: updated.visibilityRevision,
            tombstonePending: true,
          },
        },
      });
      return updated;
    });
  }

  async listVerses(input: { sourceId?: string; surahNo?: number }) {
    return this.database.client.quranVerse.findMany({
      where: {
        ...(input.sourceId ? { sourceId: input.sourceId } : {}),
        ...(input.surahNo ? { surahNo: input.surahNo } : {}),
      },
      orderBy: [{ surahNo: "asc" }, { ayahNo: "asc" }],
      take: 250,
      select: {
        id: true,
        sourceId: true,
        surahNo: true,
        surahNameAr: true,
        ayahNo: true,
        text: true,
        textSha256: true,
      },
    });
  }

  async completeness(itemId: string) {
    const item = await this.database.client.contentItem.findUnique({
      where: { id: itemId },
      include: { versions: { orderBy: { number: "desc" }, take: 1 } },
    });
    if (!item) throw new NotFoundException("Content item was not found.");
    const payload = (item.versions[0]?.payload ?? {}) as JsonObject;
    return this.completenessFor(
      item.type,
      payload,
      itemId,
      item.versions[0]?.id ?? null,
    );
  }

  async completenessFor(
    type: string,
    payload: JsonObject,
    itemId: string,
    versionId: string | null,
  ) {
    const missingFields: string[] = [];
    if (type === "LESSON") {
      const examples = Array.isArray(payload.examples) ? payload.examples : [];
      if (!examples.length) missingFields.push("examples.verseIds");
      for (const [index, example] of examples.entries()) {
        if (!example || typeof example !== "object" || Array.isArray(example)) {
          missingFields.push(`examples[${index}]`);
          continue;
        }
        const value = example as JsonObject;
        if (!Array.isArray(value.verseIds) || value.verseIds.length === 0) {
          missingFields.push(`examples[${index}].verseIds`);
        }
        const annotations = Array.isArray(value.annotations)
          ? value.annotations
          : [];
        for (const [annotationIndex, annotation] of annotations.entries()) {
          if (
            !annotation ||
            typeof annotation !== "object" ||
            Array.isArray(annotation)
          ) {
            missingFields.push(
              `examples[${index}].annotations[${annotationIndex}]`,
            );
            continue;
          }
          const record = annotation as JsonObject;
          const ruleId = typeof record.ruleId === "string" ? record.ruleId : "";
          const rule = ruleId
            ? await this.database.client.contentItem.findUnique({
                where: { id: ruleId },
                include: { versions: { orderBy: { number: "desc" }, take: 1 } },
              })
            : null;
          const rulePayload = rule?.versions[0]?.payload as
            JsonObject | undefined;
          if (
            rule?.type !== "TAJWEED_RULE" ||
            typeof rulePayload?.nameAr !== "string" ||
            !rulePayload.nameAr.trim()
          ) {
            missingFields.push(
              `examples[${index}].annotations[${annotationIndex}].ruleName`,
            );
          }
          if (
            !Number.isInteger(record.startCp) ||
            !Number.isInteger(record.endCp)
          ) {
            missingFields.push(
              `examples[${index}].annotations[${annotationIndex}].span`,
            );
          }
          if (
            typeof record.explanationAr !== "string" ||
            !record.explanationAr.trim()
          ) {
            missingFields.push(
              `examples[${index}].annotations[${annotationIndex}].explanationAr`,
            );
          }
        }
      }
      const audioIds = this.collectIds(payload, "audioAssetIds");
      if (audioIds.length) {
        const assets = await this.database.client.audioAsset.findMany({
          where: { id: { in: audioIds } },
          select: {
            id: true,
            source: true,
            rightsRef: true,
            provenanceType: true,
            sha256: true,
            bytes: true,
            durationMs: true,
            mime: true,
          },
        });
        if (assets.length !== new Set(audioIds).size)
          missingFields.push("audio.metadata.assetReference");
        for (const asset of assets) {
          if (!asset.source.trim())
            missingFields.push(`audio.${asset.id}.source`);
          if (!asset.rightsRef.trim())
            missingFields.push(`audio.${asset.id}.rightsRef`);
          if (
            asset.provenanceType !== "HUMAN_RECORDING" ||
            !asset.sha256.trim() ||
            !asset.bytes ||
            !asset.durationMs ||
            !asset.mime
          ) {
            missingFields.push(`audio.${asset.id}.technicalMetadata`);
          }
        }
      }
      const resources = Array.isArray(payload.resources)
        ? payload.resources
        : [];
      for (const [index, resource] of resources.entries()) {
        if (
          !resource ||
          typeof resource !== "object" ||
          Array.isArray(resource)
        ) {
          missingFields.push(`resources[${index}]`);
          continue;
        }
        const record = resource as JsonObject;
        for (const field of ["labelAr", "url", "rightsStatus"]) {
          if (
            typeof record[field] !== "string" ||
            !(record[field] as string).trim()
          ) {
            missingFields.push(`resources[${index}].${field}`);
          }
        }
      }
    }
    return {
      itemId,
      versionId,
      complete: missingFields.length === 0,
      missingFields,
    };
  }

  async computeContentHash(payload: JsonObject): Promise<string> {
    return this.contentHash(payload);
  }

  private async assertParent(type: string, parentId?: string) {
    const expected =
      type === "TOPIC" ? "STAGE" : type === "LESSON" ? "TOPIC" : null;
    if (!expected) {
      if (parentId)
        throw new BadRequestException(
          "This content type cannot have a parent.",
        );
      return;
    }
    if (!parentId)
      throw new BadRequestException(`${type} requires a parent item.`);
    const parent = await this.database.client.contentItem.findUnique({
      where: { id: parentId },
      select: { type: true },
    });
    if (!parent)
      throw new NotFoundException("Parent content item was not found.");
    if (parent.type !== expected) {
      throw new BadRequestException(`${type} must be a child of ${expected}.`);
    }
  }

  private assertPayload(type: string, payload: JsonObject) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new BadRequestException("Content payload must be an object.");
    }
    this.assertNoVerseText(payload);
    const requiredField: Record<string, string> = {
      STAGE: "titleAr",
      TOPIC: "titleAr",
      LESSON: "titleAr",
      TAJWEED_RULE: "nameAr",
      DICTIONARY_ENTRY: "termAr",
      DISCLAIMER: "textAr",
      RECITER: "nameAr",
    };
    const field = requiredField[type];
    if (!field) throw new BadRequestException("Unsupported content item type.");
    this.requiredString(payload, field);
    if (type === "LESSON" && payload.blocks !== undefined) {
      if (!Array.isArray(payload.blocks)) {
        throw new BadRequestException("Lesson blocks must be an array.");
      }
      for (const block of payload.blocks) {
        if (!block || typeof block !== "object" || Array.isArray(block)) {
          throw new BadRequestException("Each lesson block must be an object.");
        }
        const value = block as JsonObject;
        this.requiredString(value, "id");
        this.requiredString(value, "type");
        if (value.type !== "QURAN_EXAMPLE")
          this.requiredString(value, "textAr");
        if (value.type === "QURAN_EXAMPLE")
          this.requiredString(value, "exampleId");
      }
    }
    if (type === "LESSON" && payload.resources !== undefined) {
      if (!Array.isArray(payload.resources)) {
        throw new BadRequestException("Lesson resources must be an array.");
      }
      for (const resource of payload.resources) {
        if (
          !resource ||
          typeof resource !== "object" ||
          Array.isArray(resource)
        ) {
          throw new BadRequestException("Each resource must be an object.");
        }
        const item = resource as JsonObject;
        this.requiredString(item, "labelAr");
        this.requiredString(item, "url");
        this.requiredString(item, "rightsStatus");
        try {
          const url = new URL(String(item.url));
          if (url.protocol !== "https:") throw new Error("https required");
        } catch {
          throw new BadRequestException("Resource URLs must use HTTPS.");
        }
      }
    }
  }

  private async assertPayloadReferences(payload: JsonObject) {
    const verseIds = this.collectIds(payload, "verseIds");
    const verseById = new Map<string, { text: string; textSha256: string }>();
    const annotationRuleIds: string[] = [];
    if (verseIds.length) {
      const verses = await this.database.client.quranVerse.findMany({
        where: { id: { in: verseIds } },
        select: { id: true, text: true, textSha256: true },
      });
      if (verses.length !== new Set(verseIds).size) {
        throw new BadRequestException(
          "A referenced imported verse was not found.",
        );
      }
      for (const verse of verses) verseById.set(verse.id, verse);
    }
    const audioIds = this.collectIds(payload, "audioAssetIds");
    if (audioIds.length) {
      const assets = await this.database.client.audioAsset.findMany({
        where: { id: { in: audioIds } },
        select: { id: true },
      });
      if (assets.length !== new Set(audioIds).size) {
        throw new BadRequestException(
          "A referenced audio asset was not found.",
        );
      }
    }
    this.walkPayload(payload, (object) => {
      if (Array.isArray(object.verseIds)) {
        const verseHashes = Array.isArray(object.verseHashes)
          ? object.verseHashes
          : undefined;
        if (verseHashes && verseHashes.length !== object.verseIds.length) {
          throw new BadRequestException(
            "Verse references and hashes must align.",
          );
        }
        object.verseIds.forEach((id, index) => {
          if (typeof id !== "string") {
            throw new BadRequestException("Verse IDs must be strings.");
          }
          const verse = verseById.get(id);
          if (!verse)
            throw new BadRequestException(
              "A referenced imported verse was not found.",
            );
          const expectedHash = verseHashes?.[index];
          if (expectedHash !== undefined && expectedHash !== verse.textSha256) {
            throw new BadRequestException("A verse reference hash is stale.");
          }
        });
      }
      if (Array.isArray(object.annotations)) {
        for (const annotation of object.annotations) {
          if (
            !annotation ||
            typeof annotation !== "object" ||
            Array.isArray(annotation)
          ) {
            throw new BadRequestException(
              "Each Tajweed annotation must be an object.",
            );
          }
          const value = annotation as JsonObject;
          const verseId = this.requiredString(value, "verseId");
          const verse = verseById.get(verseId);
          if (!verse)
            throw new BadRequestException(
              "Annotation verse must be an imported reference.",
            );
          const start = value.startCp;
          const end = value.endCp;
          if (!Number.isInteger(start) || !Number.isInteger(end)) {
            throw new BadRequestException(
              "Annotation offsets must be integer code-point positions.",
            );
          }
          const totalCodePoints = [...verse.text].length;
          if (
            (start as number) < 0 ||
            (end as number) <= (start as number) ||
            (end as number) > totalCodePoints
          ) {
            throw new BadRequestException(
              "Annotation span is outside the referenced verse.",
            );
          }
          const boundaries = graphemeCodePointBoundaries(verse.text);
          if (
            !boundaries.has(start as number) ||
            !boundaries.has(end as number)
          ) {
            throw new BadRequestException(
              "Annotation span must align to grapheme boundaries.",
            );
          }
          const ruleId = this.requiredString(value, "ruleId");
          annotationRuleIds.push(ruleId);
          this.requiredString(value, "explanationAr");
        }
      }
    });
    if (annotationRuleIds.length) {
      const rules = await this.database.client.contentItem.findMany({
        where: { id: { in: annotationRuleIds }, type: "TAJWEED_RULE" },
        select: { id: true },
      });
      if (rules.length !== new Set(annotationRuleIds).size) {
        throw new BadRequestException(
          "Annotation rule must reference a Tajweed rule item.",
        );
      }
    }
  }

  private walkPayload(value: unknown, visit: (object: JsonObject) => void) {
    if (Array.isArray(value)) {
      value.forEach((item) => this.walkPayload(item, visit));
      return;
    }
    if (!value || typeof value !== "object") return;
    const object = value as JsonObject;
    visit(object);
    Object.values(object).forEach((item) => this.walkPayload(item, visit));
  }

  private async contentHash(payload: JsonObject): Promise<string> {
    await this.assertPayloadReferences(payload);
    const verseIds = [...new Set(this.collectIds(payload, "verseIds"))].sort();
    const audioIds = [
      ...new Set(this.collectIds(payload, "audioAssetIds")),
    ].sort();
    const [verses, audio] = await Promise.all([
      verseIds.length
        ? this.database.client.quranVerse.findMany({
            where: { id: { in: verseIds } },
            select: { id: true, textSha256: true },
          })
        : Promise.resolve([]),
      audioIds.length
        ? this.database.client.audioAsset.findMany({
            where: { id: { in: audioIds } },
            select: { id: true, sha256: true },
          })
        : Promise.resolve([]),
    ]);
    return createHash("sha256")
      .update(
        this.canonicalJson({
          payload,
          verseHashes: verses
            .map((verse) => [verse.id, verse.textSha256])
            .sort(([a], [b]) => String(a).localeCompare(String(b))),
          assetHashes: audio
            .map((asset) => [asset.id, asset.sha256])
            .sort(([a], [b]) => String(a).localeCompare(String(b))),
        }),
        "utf8",
      )
      .digest("hex");
  }

  private canonicalJson(value: unknown): string {
    if (Array.isArray(value))
      return `[${value.map((item) => this.canonicalJson(item)).join(",")}]`;
    if (value && typeof value === "object") {
      return `{${Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(
          ([key, item]) => `${JSON.stringify(key)}:${this.canonicalJson(item)}`,
        )
        .join(",")}}`;
    }
    return JSON.stringify(value) ?? "null";
  }

  private collectIds(value: unknown, targetKey: string): string[] {
    if (Array.isArray(value))
      return value.flatMap((item) => this.collectIds(item, targetKey));
    if (!value || typeof value !== "object") return [];
    const object = value as JsonObject;
    const own = object[targetKey];
    const found = Array.isArray(own)
      ? own.filter((id): id is string => typeof id === "string")
      : [];
    return [
      ...found,
      ...Object.values(object).flatMap((item) =>
        this.collectIds(item, targetKey),
      ),
    ];
  }

  private assertNoVerseText(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach((item) => this.assertNoVerseText(item));
      return;
    }
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      const normalized = key.toLowerCase().replace(/[_\s-]/g, "");
      if (FORBIDDEN_VERSE_TEXT_KEYS.has(normalized)) {
        throw new BadRequestException(
          "Qur’anic text must be imported, not typed into a content payload.",
        );
      }
      this.assertNoVerseText(child);
    }
  }

  private requiredString(payload: JsonObject, key: string): string {
    const value = payload[key];
    if (typeof value !== "string" || !value.trim()) {
      throw new BadRequestException(`${key} is required.`);
    }
    if (value.length > 2000) {
      throw new BadRequestException(`${key} is too long.`);
    }
    return value;
  }
}
