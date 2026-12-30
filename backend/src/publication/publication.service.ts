import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { DatabaseService } from "../database/database.service.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import { ContentService } from "../content/content.service.js";
import { PublishCheckRegistry, type JsonObject } from "./publish-checks.js";

@Injectable()
export class PublicationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly content: ContentService,
    private readonly checks: PublishCheckRegistry,
  ) {}

  async publish(user: AuthenticatedUser, versionId: string) {
    return this.database.client.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "content_versions" WHERE "id" = ${versionId}::uuid FOR UPDATE`;
      const version = await tx.contentVersion.findUnique({
        where: { id: versionId },
        include: { item: true },
      });
      if (!version) {
        throw new NotFoundException("Content version was not found.");
      }
      await tx.$queryRaw`SELECT "id" FROM "content_items" WHERE "id" = ${version.itemId}::uuid FOR UPDATE`;
      const item = await tx.contentItem.findUniqueOrThrow({
        where: { id: version.itemId },
      });

      // Idempotent retry: the requested version is already live and visible.
      if (
        version.state === "PUBLISHED" &&
        item.publishedVersionId === versionId &&
        item.hiddenAt === null
      ) {
        return this.publicationResult(item, version, {
          idempotent: true,
          reactivated: false,
        });
      }

      if (
        version.state === "PUBLISHED" &&
        item.publishedVersionId === versionId &&
        item.hiddenAt !== null
      ) {
        throw new ConflictException({
          code: "REACTIVATION_APPROVAL_REQUIRED",
          message:
            "Hidden content needs a new review and approval before reactivation.",
          fields: { itemId: item.id, versionId, hiddenAt: item.hiddenAt },
        });
      }

      if (version.state !== "APPROVED") {
        throw new ConflictException({
          code: "CONTENT_NOT_APPROVED",
          message: "Only an Approved content version can be published.",
          fields: { versionId, state: version.state },
        });
      }

      const payload = (version.payload ?? {}) as JsonObject;
      const contentHash = await this.content.computeContentHash(payload);
      if (contentHash !== version.contentHash) {
        throw new ConflictException({
          code: "CONTENT_HASH_MISMATCH",
          message:
            "The content hash does not match the approved version. Review is required again.",
          fields: { versionId },
        });
      }

      const failures = await this.checks.run({
        tx,
        item,
        version,
        payload,
      });
      if (failures.length) {
        throw new UnprocessableEntityException({
          code: "PUBLISH_CHECKS_FAILED",
          message: "One or more publication checks failed.",
          fields: { failedChecks: failures },
        });
      }

      const reactivating = item.hiddenAt !== null;
      if (reactivating && item.hiddenAt) {
        const freshApproval = await tx.reviewRecord.findFirst({
          where: {
            versionId,
            decision: "APPROVED",
            contentHash: version.contentHash,
            at: { gte: item.hiddenAt },
          },
          select: { id: true },
        });
        if (!freshApproval) {
          throw new ConflictException({
            code: "REACTIVATION_APPROVAL_REQUIRED",
            message:
              "Reactivating hidden content requires review and approval after it was hidden.",
            fields: { itemId: item.id, versionId, hiddenAt: item.hiddenAt },
          });
        }
      }

      const updatedItem = await tx.contentItem.update({
        where: { id: item.id },
        data: {
          publishedVersionId: versionId,
          ...(reactivating ? { hiddenAt: null, hiddenById: null } : {}),
          visibilityRevision: { increment: 1 },
        },
      });
      const updatedVersion = await tx.contentVersion.update({
        where: { id: versionId },
        data: { state: "PUBLISHED", lockVersion: { increment: 1 } },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "content.version.published",
          entityType: "content_version",
          entityId: versionId,
          data: {
            itemId: item.id,
            contentHash: version.contentHash,
            previousPublishedVersionId: item.publishedVersionId,
            previousState: version.state,
            state: "PUBLISHED",
            reactivated: reactivating,
            visibilityRevision: updatedItem.visibilityRevision,
          },
        },
      });
      if (reactivating) {
        await tx.auditLog.create({
          data: {
            actorId: user.userId,
            action: "content.item.reactivated",
            entityType: "content_item",
            entityId: item.id,
            data: {
              versionId,
              visibilityRevision: updatedItem.visibilityRevision,
              hiddenAt: item.hiddenAt,
            },
          },
        });
      }

      return this.publicationResult(updatedItem, updatedVersion, {
        idempotent: false,
        reactivated: reactivating,
      });
    });
  }

  async publishQueue() {
    const versions = await this.database.client.contentVersion.findMany({
      where: { state: "APPROVED" },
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
            hiddenAt: true,
          },
        },
        author: { select: { id: true, email: true } },
      },
    });
    return versions;
  }

  private publicationResult(
    item: {
      id: string;
      type: string;
      parentId: string | null;
      position: number;
      publishedVersionId: string | null;
      hiddenAt: Date | null;
      visibilityRevision: number;
    },
    version: {
      id: string;
      itemId: string;
      number: number;
      state: string;
      contentHash: string;
      lockVersion: number;
      updatedAt: Date;
    },
    flags: { idempotent: boolean; reactivated: boolean },
  ) {
    return {
      item: {
        id: item.id,
        type: item.type,
        parentId: item.parentId,
        position: item.position,
        publishedVersionId: item.publishedVersionId,
        hiddenAt: item.hiddenAt,
        visibilityRevision: item.visibilityRevision,
      },
      version: {
        id: version.id,
        itemId: version.itemId,
        number: version.number,
        state: version.state,
        contentHash: version.contentHash,
        lockVersion: version.lockVersion,
        updatedAt: version.updatedAt,
      },
      idempotent: flags.idempotent,
      reactivated: flags.reactivated,
    };
  }
}
