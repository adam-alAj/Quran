import { describe, expect, it, vi } from "vitest";
import { RateLimitGuard } from "./rate-limit.guard.js";

describe("RateLimitGuard", () => {
  it("increments a Postgres bucket and rejects requests over the configured limit", async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ hits: 3 }]);
    const guard = new RateLimitGuard(
      {
        client: {
          $queryRaw: queryRaw,
          rateLimitBucket: { deleteMany: vi.fn() },
        },
      } as never,
      { getAllAndOverride: vi.fn().mockReturnValue(false) } as never,
      {
        getOrThrow: (key: string) =>
          ({
            RATE_LIMIT_WINDOW_MS: 60_000,
            RATE_LIMIT_MAX_REQUESTS: 2,
            AUTH_REFRESH_TOKEN_PEPPER: "test-pepper",
          })[key],
      } as never,
    );
    const request = {
      ip: "127.0.0.1",
      method: "GET",
      path: "/test",
      socket: {},
    };
    const context = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => request }),
    };
    await expect(guard.canActivate(context as never)).rejects.toMatchObject({
      status: 429,
    });
    expect(queryRaw).toHaveBeenCalledOnce();
  });
});
