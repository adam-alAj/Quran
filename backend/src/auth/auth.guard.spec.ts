import { describe, expect, it, vi } from "vitest";
import { AuthGuard } from "./auth.guard.js";

describe("AuthGuard", () => {
  it("denies a protected route that has no declared route action", async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(undefined) };
    const guard = new AuthGuard(
      reflector as never,
      {} as never,
      {} as never,
      { record: vi.fn() } as never,
    );
    const context = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    };
    await expect(guard.canActivate(context as never)).rejects.toMatchObject({
      status: 403,
    });
  });
});
