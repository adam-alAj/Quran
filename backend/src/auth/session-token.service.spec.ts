import { describe, expect, it } from "vitest";
import type { DatabaseService } from "../database/database.service.js";
import { SessionTokenService } from "./session-token.service.js";

function createFixture(accessTtl = 60) {
  const sessions = new Map<string, Record<string, unknown>>();
  const user = {
    id: "user-1",
    status: "ACTIVE",
    emailVerifiedAt: new Date(),
    roles: [{ role: "LEARNER" }],
  };
  const tx = {
    $queryRaw: async () => [],
    session: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row: Record<string, unknown> = {
          ...data,
          revokedAt: null,
          replacedById: null,
          user,
        };
        sessions.set(String(row.refreshHash), row);
        return row;
      },
      findUnique: async ({
        where,
      }: {
        where: { refreshHash?: string; id?: string };
      }) =>
        where.refreshHash
          ? (sessions.get(where.refreshHash) ?? null)
          : ([...sessions.values()].find((row) => row.id === where.id) ?? null),
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const row = [...sessions.values()].find(
          (entry) => entry.id === where.id,
        );
        if (!row) throw new Error("missing session");
        Object.assign(row, data);
        return row;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { familyId: string };
        data: Record<string, unknown>;
      }) => {
        let count = 0;
        for (const row of sessions.values()) {
          if (row.familyId === where.familyId && !row.revokedAt) {
            Object.assign(row, data);
            count += 1;
          }
        }
        return { count };
      },
    },
  };
  const client = {
    user: { findUnique: async () => user },
    session: tx.session,
    $transaction: async <T>(run: (transaction: typeof tx) => Promise<T>) =>
      run(tx),
  };
  const database = { client } as unknown as DatabaseService;
  const values: Record<string, string | number> = {
    AUTH_ACCESS_TOKEN_SECRET: "test-only-access-secret-32-bytes-minimum",
    AUTH_REFRESH_TOKEN_PEPPER: "test-only-refresh-pepper-32-bytes-minimum",
    AUTH_ISSUER: "qrl-test",
    AUTH_AUDIENCE: "qrl-test-client",
    AUTH_ACCESS_TOKEN_TTL_SECONDS: accessTtl,
    AUTH_REFRESH_TOKEN_TTL_SECONDS: 3600,
  };
  const config = { getOrThrow: (key: string) => values[key] };
  return {
    service: new SessionTokenService(database, config as never),
    sessions,
  };
}

describe("SessionTokenService", () => {
  it("rotates refresh tokens and revokes the family when a rotated token is reused", async () => {
    const { service } = createFixture();
    const initial = await service.createSession("user-1");
    const rotated = await service.rotate(initial.refreshToken);
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);
    await expect(service.rotate(initial.refreshToken)).rejects.toMatchObject({
      status: 401,
    });
    await expect(service.rotate(rotated.refreshToken)).rejects.toMatchObject({
      status: 401,
    });
  });

  it("rejects an expired access token", async () => {
    const { service } = createFixture(1);
    const tokens = await service.createSession("user-1");
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    await expect(
      service.authenticateAccessToken(tokens.accessToken),
    ).rejects.toMatchObject({ status: 401 });
  });
});
