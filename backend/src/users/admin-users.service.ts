import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Prisma, UserRoleName } from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";

export type AdminUserSummary = {
  id: string;
  email: string;
  displayName: string | null;
  status: "ACTIVE" | "DISABLED";
  role: UserRoleName | null;
  grantedAt: string | null;
  grantedById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminUserPage = {
  items: AdminUserSummary[];
  nextCursor: string | null;
};

const userSelection = {
  id: true,
  email: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  profile: { select: { displayName: true } },
  roles: {
    select: { role: true, grantedAt: true, grantedById: true },
    take: 1,
  },
} satisfies Prisma.UserSelect;

type SelectedUser = Prisma.UserGetPayload<{ select: typeof userSelection }>;

@Injectable()
export class AdminUsersService {
  constructor(private readonly database: DatabaseService) {}

  async list(input: {
    q?: string;
    cursor?: string;
    limit?: number;
  }): Promise<AdminUserPage> {
    const limit = input.limit ?? 50;
    if (input.cursor) await this.assertCursor(input.cursor);
    const search = input.q?.trim();
    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { email: { contains: search, mode: "insensitive" } },
            {
              profile: {
                is: { displayName: { contains: search, mode: "insensitive" } },
              },
            },
          ],
        }
      : {};
    const rows = await this.database.client.user.findMany({
      where,
      select: userSelection,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    return {
      items: page.map((row) => this.toSummary(row)),
      nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
    };
  }

  async get(userId: string): Promise<AdminUserSummary> {
    const user = await this.database.client.user.findUnique({
      where: { id: userId },
      select: userSelection,
    });
    if (!user) throw new NotFoundException("User not found.");
    return this.toSummary(user);
  }

  private async assertCursor(cursor: string): Promise<void> {
    const exists = await this.database.client.user.findUnique({
      where: { id: cursor },
      select: { id: true },
    });
    if (!exists) {
      throw new BadRequestException({
        code: "INVALID_CURSOR",
        message: "Cursor not found.",
      });
    }
  }

  private toSummary(user: SelectedUser): AdminUserSummary {
    const role = user.roles[0];
    return {
      id: user.id,
      email: user.email,
      displayName: user.profile?.displayName ?? null,
      status: user.status,
      role: role?.role ?? null,
      grantedAt: role ? role.grantedAt.toISOString() : null,
      grantedById: role?.grantedById ?? null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
