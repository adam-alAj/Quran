import { describe, expect, it } from "vitest";
import { PasswordHashService } from "./password-hash.service.js";

describe("PasswordHashService", () => {
  it("uses Argon2id hashes and verifies only the matching password", async () => {
    const service = new PasswordHashService();
    const hash = await service.hash("correct horse battery staple");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    await expect(
      service.verify(hash, "correct horse battery staple"),
    ).resolves.toBe(true);
    await expect(service.verify(hash, "wrong password")).resolves.toBe(false);
  });
});
