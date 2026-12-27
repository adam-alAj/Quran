import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  HttpStatus,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import type { Request } from "express";
import { createHmac } from "node:crypto";
import { DatabaseService } from "../database/database.service.js";

export const RATE_LIMIT_SKIP_KEY = "qrl:rate-limit-skip";
export const SkipRateLimit = () => SetMetadata(RATE_LIMIT_SKIP_KEY, true);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windowMs: number;
  private readonly maximum: number;
  private readonly key: string;
  private cleanupCounter = 0;

  constructor(
    private readonly database: DatabaseService,
    private readonly reflector: Reflector,
    config: ConfigService,
  ) {
    this.windowMs = config.getOrThrow<number>("RATE_LIMIT_WINDOW_MS");
    this.maximum = config.getOrThrow<number>("RATE_LIMIT_MAX_REQUESTS");
    this.key = config.getOrThrow<string>("AUTH_REFRESH_TOKEN_PEPPER");
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skip = this.reflector.getAllAndOverride<boolean>(
      RATE_LIMIT_SKIP_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skip) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const remote = request.ip || request.socket.remoteAddress || "unknown";
    const route = `${request.method}:${request.path}`;
    const keyHash = createHmac("sha256", this.key)
      .update(`${remote}:${route}`)
      .digest("hex");
    const currentMs = Date.now();
    const windowMs = Math.floor(currentMs / this.windowMs) * this.windowMs;
    const windowAt = new Date(windowMs);
    const expiresAt = new Date(windowMs + this.windowMs * 2);
    const rows = await this.database.client.$queryRaw<Array<{ hits: number }>>`
      INSERT INTO "rate_limit_buckets" ("key_hash", "window_at", "hits", "expires_at")
      VALUES (${keyHash}, ${windowAt}, 1, ${expiresAt})
      ON CONFLICT ("key_hash", "window_at") DO UPDATE
      SET "hits" = "rate_limit_buckets"."hits" + 1
      RETURNING "hits"
    `;
    if ((rows[0]?.hits ?? this.maximum + 1) > this.maximum) {
      throw new HttpException(
        "Request rate limit exceeded.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    this.cleanupCounter += 1;
    if (this.cleanupCounter >= 256) {
      this.cleanupCounter = 0;
      await this.database.client.rateLimitBucket.deleteMany({
        where: { expiresAt: { lt: new Date(currentMs) } },
      });
    }
    return true;
  }
}
