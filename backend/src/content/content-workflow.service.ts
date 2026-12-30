import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type {
  ContentVersionState,
  Prisma,
  ReviewDecision,
} from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import { AudioService } from "./audio.service.js";
import { ContentService } from "./content.service.js";
import { diffContentPayloads } from "./content-diff.js";

export const ALLOWED_CONTENT_TRANSITIONS: Readonly<
  Record<ContentVersionState, readonly ContentVersionState[]>
> = {
  DRAFT: ["UNDER_REVIEW"],
  UNDER_REVIEW: ["APPROVED", "DRAFT"],
  APPROVED: ["PUBLISHED"],
  PUBLISHED: [],
};

export function canTransitionContentState(
  from: ContentVersionState,
  to: ContentVersionState,
): boolean {
  return ALLOWED_CONTENT_TRANSITIONS[from].includes(to);
}

export function assertContentTransition(
  from: ContentVersionState,
  to: ContentVersionState,
): void {
  if (!canTransitionContentState(from, to)) {
    throw new ConflictException({
      code: "INVALID_CONTENT_TRANSITION",
      message: `Content state cannot move from ${from} to ${to}.`,
    });
  }
}

type JsonObject = Record<string, unknown>;

@Injectable()
export class ContentWorkflowService {
  constructor(
    private readonly database: DatabaseService,
    private readonly content: ContentService,
    private readonly audio: AudioService,
  ) {}

  async submit(user: AuthenticatedUser, versionId: string) {
    return this.database.client.$transaction(async (tx) => {
      const version = await this.lockVersion(tx, versionId);
      assertContentTransition(version.state, "UNDER_REVIEW");
      const payload = version.payload as JsonObject;
      const completeness = await this.content.completenessFor(
        version.item.type,
        payload,
        version.itemId,
        version.id,
      );
      if (!completeness.complete) {
        throw new BadRequestException({
          code: "CONTENT_INCOMPLETE",
          message: "Required content metadata is missing.",
          fields: {
            missingFields: completeness.missingFields,
            itemId: version.itemId,
            versionId: version.id,
          },
        });
      }
      const contentHash = await this.assertHashMatches(version, payload);
      const updated = await tx.contentVersion.update({
        where: { id: versionId },
        data: { state: "UNDER_REVIEW", lockVersion: { increment: 1 } },
      });
      await this.recordReview(tx, {
        versionId,
        actorId: user.userId,
        decision: "SUBMITTED",
        comment: null,
        contentHash,
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.version.submitted",
          entityType: "content_version",
          entityId: versionId,
          data: {
            itemId: version.itemId,
            contentHash,
            previousState: version.state,
            state: "UNDER_REVIEW",
          },
        },
      });
      return updated;
    });
  }

  async approve(
    user: AuthenticatedUser,
    versionId: string,
    input: { comment?: string },
  ) {
    return this.database.client.$transaction(async (tx) => {
      const version = await this.lockVersion(tx, versionId);
      assertContentTransition(version.state, "APPROVED");
      const payload = version.payload as JsonObject;
      const contentHash = await this.assertHashMatches(version, payload);
      const comment = input.comment?.trim() || null;
      const updated = await tx.contentVersion.update({
        where: { id: versionId },
        data: { state: "APPROVED", lockVersion: { increment: 1 } },
      });
      const reviewRecord = await this.recordReview(tx, {
        versionId,
        actorId: user.userId,
        decision: "APPROVED",
        comment,
        contentHash,
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.version.approved",
          entityType: "content_version",
          entityId: versionId,
          data: {
            itemId: version.itemId,
            contentHash,
            reviewRecordId: reviewRecord.id,
            previousState: version.state,
            state: "APPROVED",
          },
        },
      });
      return { ...updated, reviewRecord };
    });
  }

  async reject(
    user: AuthenticatedUser,
    versionId: string,
    input: { comment: string },
  ) {
    const comment = input.comment.trim();
    if (!comment) {
      throw new BadRequestException({
        code: "REJECTION_COMMENT_REQUIRED",
        message: "A rejection comment is required.",
      });
    }
    return this.database.client.$transaction(async (tx) => {
      const version = await this.lockVersion(tx, versionId);
      assertContentTransition(version.state, "DRAFT");
      const updated = await tx.contentVersion.update({
        where: { id: versionId },
        data: { state: "DRAFT", lockVersion: { increment: 1 } },
      });
      const reviewRecord = await this.recordReview(tx, {
        versionId,
        actorId: user.userId,
        decision: "REJECTED",
        comment,
        contentHash: version.contentHash,
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.version.rejected",
          entityType: "content_version",
          entityId: versionId,
          data: {
            itemId: version.itemId,
            contentHash: version.contentHash,
            reviewRecordId: reviewRecord.id,
            comment,
            previousState: version.state,
            state: "DRAFT",
          },
        },
      });
      return { ...updated, reviewRecord };
    });
  }

  async reviewQueue() {
    const versions = await this.database.client.contentVersion.findMany({
      where: { state: "UNDER_REVIEW" },
      orderBy: { updatedAt: "asc" },
      take: 100,
      include: {
        item: {
          select: {
            id: true,
            type: true,
            parentId: true,
            position: true,
            publishedVersionId: true,
          },
        },
        author: { select: { id: true, email: true } },
      },
    });
    const records = await this.reviewRecordsFor(
      versions.map((version) => version.id),
    );
    return versions.map((version) => ({
      ...version,
      reviewRecords: records
        .filter((record) => record.versionId === version.id)
        .slice(-5)
        .reverse(),
    }));
  }

  async versionDetail(versionId: string) {
    const version = await this.database.client.contentVersion.findUnique({
      where: { id: versionId },
      include: {
        item: { include: { publishedVersion: true } },
        author: { select: { id: true, email: true } },
      },
    });
    if (!version) {
      throw new NotFoundException("Content version was not found.");
    }
    const reviewRecords = await this.reviewRecordsFor([version.id]);
    const payload = (version.payload ?? {}) as JsonObject;
    const completeness = await this.content.completenessFor(
      version.item.type,
      payload,
      version.itemId,
      version.id,
    );
    const keys = (names: string[]) => new Set(names);
    const verseIds = collectStrings(payload, keys(["verseIds", "verseId"]));
    const ruleIds = collectStrings(payload, keys(["ruleId"]));
    const audioIds = collectStrings(payload, keys(["audioAssetIds"]));

    const [verses, rules, audioAssets] = await Promise.all([
      verseIds.length
        ? this.database.client.quranVerse.findMany({
            where: { id: { in: verseIds } },
            select: {
              id: true,
              sourceId: true,
              surahNo: true,
              surahNameAr: true,
              ayahNo: true,
              text: true,
              textSha256: true,
            },
          })
        : Promise.resolve([]),
      ruleIds.length
        ? this.database.client.contentItem.findMany({
            where: { id: { in: ruleIds }, type: "TAJWEED_RULE" },
            include: { versions: { orderBy: { number: "desc" }, take: 1 } },
          })
        : Promise.resolve([]),
      audioIds.length
        ? this.database.client.audioAsset.findMany({
            where: { id: { in: audioIds } },
          })
        : Promise.resolve([]),
    ]);

    const audio = await Promise.all(
      audioAssets.map(async (asset) => {
        let signedUrl: string | null;
        try {
          signedUrl = (await this.audio.signedReadUrl(asset.id)).url;
        } catch {
          signedUrl = null;
        }
        return {
          id: asset.id,
          reciterId: asset.reciterId,
          bytes: asset.bytes,
          durationMs: asset.durationMs,
          mime: asset.mime,
          sha256: asset.sha256,
          source: asset.source,
          rightsRef: asset.rightsRef,
          provenanceType: asset.provenanceType,
          signedUrl,
        };
      }),
    );

    const published = version.item.publishedVersion;
    return {
      version: {
        id: version.id,
        itemId: version.itemId,
        number: version.number,
        state: version.state,
        lockVersion: version.lockVersion,
        payload,
        contentHash: version.contentHash,
        authorId: version.authorId,
        createdAt: version.createdAt,
        updatedAt: version.updatedAt,
      },
      item: {
        id: version.item.id,
        type: version.item.type,
        parentId: version.item.parentId,
        position: version.item.position,
        publishedVersionId: version.item.publishedVersionId,
        hiddenAt: version.item.hiddenAt,
      },
      author: version.author,
      completeness,
      references: {
        verses,
        rules: rules.map((rule) => ({
          id: rule.id,
          nameAr:
            (rule.versions[0]?.payload as JsonObject | undefined)?.nameAr ??
            null,
        })),
        audio,
      },
      publishedVersion: published
        ? {
            id: published.id,
            number: published.number,
            payload: published.payload,
            contentHash: published.contentHash,
            updatedAt: published.updatedAt,
          }
        : null,
      changes: published ? diffContentPayloads(published.payload, payload) : [],
      reviewRecords,
    };
  }

  private async reviewRecordsFor(versionIds: string[]) {
    if (!versionIds.length) return [];
    const records = await this.database.client.reviewRecord.findMany({
      where: { versionId: { in: versionIds } },
      orderBy: { at: "asc" },
    });
    const actorIds = [...new Set(records.map((record) => record.actorId))];
    const actors = actorIds.length
      ? await this.database.client.user.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, email: true },
        })
      : [];
    const actorById = new Map(actors.map((actor) => [actor.id, actor]));
    return records.map((record) => ({
      ...record,
      actor: actorById.get(record.actorId) ?? null,
    }));
  }

  private async lockVersion(tx: Prisma.TransactionClient, versionId: string) {
    await tx.$queryRaw`SELECT "id" FROM "content_versions" WHERE "id" = ${versionId}::uuid FOR UPDATE`;
    const version = await tx.contentVersion.findUnique({
      where: { id: versionId },
      include: { item: true },
    });
    if (!version) {
      throw new NotFoundException("Content version was not found.");
    }
    return version;
  }

  private async assertHashMatches(
    version: { payload: Prisma.JsonValue; contentHash: string },
    payload: JsonObject,
  ) {
    const contentHash = await this.content.computeContentHash(payload);
    if (contentHash !== version.contentHash) {
      throw new ConflictException({
        code: "CONTENT_HASH_MISMATCH",
        message: "Content hash does not match the stored version.",
      });
    }
    return contentHash;
  }

  private async recordReview(
    tx: Prisma.TransactionClient,
    input: {
      versionId: string;
      actorId: string;
      decision: ReviewDecision;
      comment: string | null;
      contentHash: string;
    },
  ) {
    return tx.reviewRecord.create({
      data: {
        versionId: input.versionId,
        actorId: input.actorId,
        decision: input.decision,
        comment: input.comment,
        contentHash: input.contentHash,
      },
    });
  }
}

function collectStrings(value: unknown, keys: Set<string>): string[] {
  const found = new Set<string>();
  const visit = (current: unknown): void => {
    if (Array.isArray(current)) {
      current.forEach(visit);
      return;
    }
    if (!current || typeof current !== "object") return;
    for (const [key, child] of Object.entries(current)) {
      if (keys.has(key)) {
        if (typeof child === "string") found.add(child);
        else if (Array.isArray(child)) {
          child.forEach((item) => {
            if (typeof item === "string") found.add(item);
          });
        }
      }
      visit(child);
    }
  };
  visit(value);
  return [...found];
}
