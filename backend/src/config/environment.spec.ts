import { describe, expect, it } from "vitest";
import { validateEnvironment } from "./environment.js";

describe("validateEnvironment", () => {
  it("fails startup validation when DATABASE_URL is absent", () => {
    expect(() => validateEnvironment({ NODE_ENV: "test" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("accepts a PostgreSQL URL and supplies safe defaults", () => {
    expect(
      validateEnvironment({
        NODE_ENV: "test",
        DATABASE_URL: "postgresql://qrl:qrl@localhost:5432/qrl",
      }),
    ).toMatchObject({
      NODE_ENV: "test",
      PORT: 3000,
      LOG_LEVEL: "info",
    });
  });

  it("requires an HTTPS public URL in production for verification and recovery links", () => {
    const base = {
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://qrl:qrl@db.example:5432/qrl",
      AUTH_ACCESS_TOKEN_SECRET:
        "test-production-access-secret-at-least-32-bytes",
      AUTH_REFRESH_TOKEN_PEPPER:
        "test-production-refresh-pepper-32-bytes-minimum",
      AUTH_REFRESH_TOKEN_TTL_SECONDS: 2_592_000,
      CORS_ORIGINS: "https://app.example",
    };
    expect(() => validateEnvironment(base)).toThrow(/AUTH_PUBLIC_BASE_URL/);
    expect(() =>
      validateEnvironment({
        ...base,
        AUTH_PUBLIC_BASE_URL: "http://api.example",
      }),
    ).toThrow(/AUTH_PUBLIC_BASE_URL/);
    expect(
      validateEnvironment({
        ...base,
        AUTH_PUBLIC_BASE_URL: "https://api.example",
      }),
    ).toMatchObject({ AUTH_PUBLIC_BASE_URL: "https://api.example" });
  });
});
