import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type {
  Prisma,
  UserRoleName,
  UserStatus,
} from "../generated/prisma/client.js";
import { isApplicationRole } from "../auth/access-policy.js";
import { AuditService } from "../audit/audit.service.js";
import { DatabaseService } from "../database/database.service.js";

type LockedUser = {
  id: string;
  status: UserStatus;
  roles: Array<{ role: UserRoleName }>;
};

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
    this.assertRole(input.role);

    await this.database.client.$transaction(
      async (tx) => {
        await this.requireActiveAdmin(tx, input.actorId);
        const user = await this.findUser(tx, input.userId);
        const hasRole = user.roles.some((entry) => entry.role === input.role);

        if (input.operation === "assign") {
          const otherRole = user.roles.find(
            (entry) => entry.role !== input.role,
          );
          if (otherRole) {
            throw new ConflictException(
              "An account may hold only one role: ADMIN or LEARNER.",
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
          await this.assertNotLastActiveAdmin(tx, user, input.role);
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

  // Sets the single role of an account. Offering ADMIN replaces LEARNER and
  // vice versa in one transaction; removing the last active ADMIN is blocked.
  async setRole(input: {
    actorId: string;
    userId: string;
    role: UserRoleName;
  }): Promise<void> {
    this.assertRole(input.role);

    await this.database.client.$transaction(
      async (tx) => {
        await this.requireActiveAdmin(tx, input.actorId);
        const user = await this.findUser(tx, input.userId);
        const current = user.roles[0]?.role ?? null;
        if (current === input.role) return;

        if (current) {
          await this.assertNotLastActiveAdmin(tx, user, current);
          await tx.userRole.delete({
            where: { userId_role: { userId: input.userId, role: current } },
          });
          await tx.auditLog.create({
            data: {
              actorId: input.actorId,
              action: "role.remove",
              entityType: "user_role",
              entityId: input.userId,
              data: { role: current },
            },
          });
        }

        await tx.userRole.create({
          data: {
            userId: input.userId,
            role: input.role,
            grantedById: input.actorId,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: input.actorId,
            action: "role.assign",
            entityType: "user_role",
            entityId: input.userId,
            data: { role: input.role },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  }

  async setStatus(input: {
    actorId: string;
    userId: string;
    status: UserStatus;
  }): Promise<void> {
    if (input.status !== "ACTIVE" && input.status !== "DISABLED") {
      throw new ConflictException("User status must be ACTIVE or DISABLED.");
    }

    await this.database.client.$transaction(
      async (tx) => {
        await this.requireActiveAdmin(tx, input.actorId);
        const user = await this.findUser(tx, input.userId);
        if (user.status === input.status) return;
        if (
          input.status === "DISABLED" &&
          user.status === "ACTIVE" &&
          user.roles.some((entry) => entry.role === "ADMIN")
        ) {
          const otherActiveAdmins = await tx.userRole.count({
            where: {
              role: "ADMIN",
              userId: { not: input.userId },
              user: { status: "ACTIVE" },
            },
          });
          if (otherActiveAdmins === 0) {
            throw new ConflictException(
              "The last active ADMIN cannot be deactivated.",
            );
          }
        }
        await tx.user.update({
          where: { id: input.userId },
          data: { status: input.status },
        });
        await tx.auditLog.create({
          data: {
            actorId: input.actorId,
            action:
              input.status === "DISABLED" ? "user.disable" : "user.enable",
            entityType: "user",
            entityId: input.userId,
            data: { status: input.status },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  }

  private assertRole(role: unknown): asserts role is UserRoleName {
    if (!isApplicationRole(role)) {
      throw new ConflictException(
        "Only ADMIN and LEARNER are assignable roles.",
      );
    }
  }

  private async requireActiveAdmin(
    tx: Prisma.TransactionClient,
    actorId: string,
  ): Promise<void> {
    const actor = await tx.user.findUnique({
      where: { id: actorId },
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
  }

  private async findUser(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<LockedUser> {
    const user = await tx.user.findUnique({
      where: { id: userId },
      include: { roles: true },
    });
    if (!user) throw new NotFoundException("User not found.");
    return user;
  }

  private async assertNotLastActiveAdmin(
    tx: Prisma.TransactionClient,
    user: LockedUser,
    role: UserRoleName,
  ): Promise<void> {
    if (role !== "ADMIN" || user.status !== "ACTIVE") return;
    const otherActiveAdmins = await tx.userRole.count({
      where: {
        role: "ADMIN",
        userId: { not: user.id },
        user: { status: "ACTIVE" },
      },
    });
    if (otherActiveAdmins === 0) {
      throw new ConflictException("The last active ADMIN cannot be removed.");
    }
  }
}
