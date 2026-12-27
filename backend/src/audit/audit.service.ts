import { Injectable } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";

export type AuditRecordInput = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  data?: Prisma.InputJsonValue;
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
}
