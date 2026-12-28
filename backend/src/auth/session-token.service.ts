import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { DatabaseService } from "../database/database.service.js";
import type { AuthenticatedUser } from "./auth.types.js";

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
};

type RefreshOutcome =
  | {
      kind: "rotated";
      sessionId: string;
      userId: string;
      roles: AuthenticatedUser["roles"];
    }
  | { kind: "invalid" | "expired" | "reuse" | "disabled" };

@Injectable()
export class SessionTokenService {
  private readonly accessSecret: Uint8Array;
  private readonly refreshPepper: string;
  private readonly issuer: string;
  private readonly audience: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;

  constructor(
    private readonly database: DatabaseService,
    config: ConfigService,
  ) {
    const accessSecret = config.getOrThrow<string>("AUTH_ACCESS_TOKEN_SECRET");
    if (Buffer.byteLength(accessSecret, "utf8") < 32) {
      throw new Error(
        "AUTH_ACCESS_TOKEN_SECRET must contain at least 32 bytes.",
      );
    }
    this.accessSecret = new TextEncoder().encode(accessSecret);
    this.refreshPepper = config.getOrThrow<string>("AUTH_REFRESH_TOKEN_PEPPER");
    this.issuer = config.getOrThrow<string>("AUTH_ISSUER");
    this.audience = config.getOrThrow<string>("AUTH_AUDIENCE");
    this.accessTtlSeconds = config.getOrThrow<number>(
      "AUTH_ACCESS_TOKEN_TTL_SECONDS",
    );
    this.refreshTtlSeconds = config.getOrThrow<number>(
      "AUTH_REFRESH_TOKEN_TTL_SECONDS",
    );
  }

  async createSession(userId: string): Promise<TokenPair> {
    const user = await this.database.client.user.findUnique({
      where: { id: userId },
      include: { roles: true },
    });
    if (
      !user ||
      user.status !== "ACTIVE" ||
      user.roles.length === 0 ||
      (!user.emailVerifiedAt && !user.roles.some(({ role }) => role === "ADMIN"))
    ) {
      throw new UnauthorizedException();
    }

    const now = new Date();
    const sessionId = randomUUID();
    const familyId = randomUUID();
    const refreshToken = randomBytes(32).toString("base64url");
    const refreshExpiresAt = new Date(
      now.getTime() + this.refreshTtlSeconds * 1000,
    );
    await this.database.client.session.create({
      data: {
        id: sessionId,
        familyId,
        userId,
        refreshHash: this.hashRefreshToken(refreshToken),
        expiresAt: refreshExpiresAt,
        lastUsedAt: now,
      },
    });
    return {
      accessToken: await this.signAccessToken(userId, sessionId, now),
      refreshToken,
      accessExpiresAt: new Date(now.getTime() + this.accessTtlSeconds * 1000),
      refreshExpiresAt,
    };
  }

  async rotate(refreshToken: string): Promise<TokenPair> {
    if (!refreshToken) throw new UnauthorizedException();
    const oldHash = this.hashRefreshToken(refreshToken);
    const now = new Date();
    const nextRefreshToken = randomBytes(32).toString("base64url");
    const nextSessionId = randomUUID();
    const nextRefreshExpiresAt = new Date(
      now.getTime() + this.refreshTtlSeconds * 1000,
    );

    const outcome = await this.database.client.$transaction(
      async (tx): Promise<RefreshOutcome> => {
        await tx.$queryRaw`SELECT "id" FROM "sessions" WHERE "refresh_hash" = ${oldHash} FOR UPDATE`;
        const prior = await tx.session.findUnique({
          where: { refreshHash: oldHash },
          include: { user: { include: { roles: true } } },
        });
        if (!prior) return { kind: "invalid" };
        if (prior.revokedAt) {
          if (prior.replacedById) {
            await tx.session.updateMany({
              where: { familyId: prior.familyId, revokedAt: null },
              data: { revokedAt: now },
            });
            return { kind: "reuse" };
          }
          return { kind: "invalid" };
        }
        if (prior.expiresAt <= now) {
          await tx.session.update({
            where: { id: prior.id },
            data: { revokedAt: now },
          });
          return { kind: "expired" };
        }
          if (
            prior.user.status !== "ACTIVE" ||
            prior.user.roles.length === 0 ||
            (!prior.user.emailVerifiedAt &&
              !prior.user.roles.some(({ role }) => role === "ADMIN"))
          ) {
            await tx.session.updateMany({
            where: { familyId: prior.familyId, revokedAt: null },
            data: { revokedAt: now },
            });
            return { kind: "disabled" };
        }

        await tx.session.create({
          data: {
            id: nextSessionId,
            familyId: prior.familyId,
            userId: prior.userId,
            refreshHash: this.hashRefreshToken(nextRefreshToken),
            expiresAt: nextRefreshExpiresAt,
            lastUsedAt: now,
          },
        });
        await tx.session.update({
          where: { id: prior.id },
          data: {
            revokedAt: now,
            replacedById: nextSessionId,
            lastUsedAt: now,
          },
        });
        return {
          kind: "rotated",
          sessionId: nextSessionId,
          userId: prior.userId,
          roles: prior.user.roles.map(({ role }) => role),
        };
      },
    );

    if (outcome.kind !== "rotated") throw new UnauthorizedException();
    return {
      accessToken: await this.signAccessToken(
        outcome.userId,
        outcome.sessionId,
        now,
      ),
      refreshToken: nextRefreshToken,
      accessExpiresAt: new Date(now.getTime() + this.accessTtlSeconds * 1000),
      refreshExpiresAt: nextRefreshExpiresAt,
    };
  }

  async authenticateAccessToken(token: string): Promise<AuthenticatedUser> {
    try {
      const { payload } = await jwtVerify(token, this.accessSecret, {
        issuer: this.issuer,
        audience: this.audience,
      });
      if (typeof payload.sub !== "string" || typeof payload.sid !== "string") {
        throw new UnauthorizedException();
      }
      const session = await this.database.client.session.findUnique({
        where: { id: payload.sid },
        include: { user: { include: { roles: true } } },
      });
      const now = new Date();
      if (
        !session ||
        session.userId !== payload.sub ||
        session.revokedAt ||
        session.expiresAt <= now ||
        session.user.status !== "ACTIVE"
      ) {
        throw new UnauthorizedException();
      }
      return {
        userId: session.userId,
        sessionId: session.id,
        roles: session.user.roles.map(({ role }) => role),
      };
    } catch {
      throw new UnauthorizedException();
    }
  }

  async revoke(sessionId: string, userId: string): Promise<void> {
    await this.database.client.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeByRefreshToken(refreshToken: string): Promise<void> {
    if (!refreshToken) return;
    await this.database.client.session.updateMany({
      where: {
        refreshHash: this.hashRefreshToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private hashRefreshToken(token: string): string {
    return createHmac("sha256", this.refreshPepper).update(token).digest("hex");
  }

  private signAccessToken(
    userId: string,
    sessionId: string,
    now: Date,
  ): Promise<string> {
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(userId)
      .setIssuer(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt(Math.floor(now.getTime() / 1000))
      .setExpirationTime(
        Math.floor(now.getTime() / 1000) + this.accessTtlSeconds,
      )
      .sign(this.accessSecret);
  }
}
