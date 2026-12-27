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
});
