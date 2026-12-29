import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import {
  PreferenceRegistry,
  type PreferenceDefinition,
} from "./preference-registry.js";

const testPreference: PreferenceDefinition = {
  key: "studyMode",
  label: "Synthetic study mode",
  type: "enum",
  allowedValues: ["guided", "independent"],
  defaultValue: "guided",
};

describe("PreferenceRegistry", () => {
  it("US-006-AC1 exposes an empty production registry without invented preferences", () => {
    expect(new PreferenceRegistry([]).list()).toEqual([]);
  });

  it("US-006-AC2 accepts only a value from a test-only registry entry", () => {
    const registry = new PreferenceRegistry([testPreference]);
    expect(registry.validatePatch({ studyMode: "independent" })).toEqual({
      studyMode: "independent",
    });
  });

  it("US-006-AC3 rejects invalid values and unknown keys with VALIDATION_FAILED", () => {
    const registry = new PreferenceRegistry([testPreference]);
    try {
      registry.validatePatch({
        studyMode: "unsupported",
        inventedPreference: true,
      });
      expect.fail("Expected preference validation to reject the patch.");
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        code: "VALIDATION_FAILED",
      });
    }
  });
});
