import { BadRequestException, Injectable } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";

export type AuditRecordInput = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  data?: Prisma.InputJsonValue;
};

export type AuditListInput = {
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  cursor?: string;
  limit?: number;
};

export type AuditEntry = {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  data: Prisma.JsonValue;
  at: string;
};

@Injectable()
export class AuditService {
  constructor(private readonly database: DatabaseService) {}

  async record(input: AuditRecordInput): Promise<void> {
    await this.database.client.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        data: input.data ?? {},
      },
    });
  }

  async list(
    input: AuditListInput,
  ): Promise<{ items: AuditEntry[]; nextCursor: string | null }> {
    const limit = input.limit ?? 50;
    if (input.cursor) {
      const exists = await this.database.client.auditLog.findUnique({
        where: { id: input.cursor },
        select: { id: true },
      });
      if (!exists) {
        throw new BadRequestException({
          code: "INVALID_CURSOR",
          message: "Cursor not found.",
        });
      }
    }
    const where: Prisma.AuditLogWhereInput = {
      ...(input.actorId ? { actorId: input.actorId } : {}),
      ...(input.action
        ? { action: { contains: input.action, mode: "insensitive" } }
        : {}),
      ...(input.entityType
        ? { entityType: { contains: input.entityType, mode: "insensitive" } }
        : {}),
      ...(input.entityId ? { entityId: input.entityId } : {}),
    };
    const rows = await this.database.client.auditLog.findMany({
      where,
      orderBy: [{ at: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    return {
      items: page.map((row) => ({
        id: row.id,
        actorId: row.actorId,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        data: row.data,
        at: row.at.toISOString(),
      })),
      nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
    };
  }
}
