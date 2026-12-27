import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { UserRoleName } from "../generated/prisma/client.js";
import { AuditService } from "../audit/audit.service.js";
import { DatabaseService } from "../database/database.service.js";

const VALID_ROLES = new Set<UserRoleName>(["ADMIN", "LEARNER"]);

@Injectable()
export class RoleAssignmentService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  async bootstrapFirstAdmin(input: {
    email: string;
    passwordHash: string;
  }): Promise<string> {
    return this.database.client.$transaction(
      async (tx) => {
        const activeAdmins = await tx.userRole.count({
          where: { role: "ADMIN", user: { status: "ACTIVE" } },
        });
        if (activeAdmins > 0) {
          throw new ConflictException("An active ADMIN already exists.");
        }
        const user = await tx.user.create({
          data: {
            email: input.email,
            passwordHash: input.passwordHash,
            roles: { create: { role: "ADMIN" } },
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: "admin.bootstrap",
            entityType: "user_role",
            entityId: user.id,
            data: { role: "ADMIN" },
          },
        });
        return user.id;
      },
      { isolationLevel: "Serializable" },
    );
  }

  async assign(input: {
    actorId: string;
    userId: string;
    role: UserRoleName;
    operation: "assign" | "remove";
  }): Promise<void> {
    if (!VALID_ROLES.has(input.role)) {
      throw new ConflictException(
        "Only ADMIN and LEARNER are assignable roles.",
      );
    }

    await this.database.client.$transaction(
      async (tx) => {
        const actor = await tx.user.findUnique({
          where: { id: input.actorId },
          include: { roles: true },
        });
        if (
          !actor ||
          actor.status !== "ACTIVE" ||
          !actor.roles.some((entry) => entry.role === "ADMIN")
        ) {
          throw new ForbiddenException(
            "An active ADMIN is required to change roles.",
          );
        }
        const user = await tx.user.findUnique({
          where: { id: input.userId },
          include: { roles: true },
        });
        if (!user) throw new NotFoundException("User not found.");
        const hasRole = user.roles.some((entry) => entry.role === input.role);

        if (input.operation === "assign") {
          const otherRole = user.roles.find(
            (entry) => entry.role !== input.role,
          );
          if (otherRole) {
            throw new ConflictException(
              "D-19 has not decided whether one account may hold both roles; assignment was denied.",
            );
          }
          if (hasRole) return;
          await tx.userRole.create({
            data: {
              userId: input.userId,
              role: input.role,
              grantedById: input.actorId,
            },
          });
        } else {
          if (!hasRole) return;
          if (input.role === "ADMIN" && user.status === "ACTIVE") {
            const otherActiveAdmins = await tx.userRole.count({
              where: {
                role: "ADMIN",
                userId: { not: input.userId },
                user: { status: "ACTIVE" },
              },
            });
            if (otherActiveAdmins === 0) {
              throw new ConflictException(
                "The last active ADMIN cannot be removed.",
              );
            }
          }
          await tx.userRole.delete({
            where: { userId_role: { userId: input.userId, role: input.role } },
          });
        }

        await tx.auditLog.create({
          data: {
            actorId: input.actorId,
            action: `role.${input.operation.toLowerCase()}`,
            entityType: "user_role",
            entityId: input.userId,
            data: { role: input.role },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  }
}
