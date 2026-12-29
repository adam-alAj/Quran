import { BadRequestException, Inject, Injectable } from "@nestjs/common";

export const LEARNING_PREFERENCE_DEFINITIONS =
  "LEARNING_PREFERENCE_DEFINITIONS";

export type PreferenceScalar = string | number | boolean;
export type PreferenceType = "string" | "number" | "boolean" | "enum";

export type PreferenceDefinition = {
  key: string;
  label: string;
  type: PreferenceType;
  allowedValues?: readonly PreferenceScalar[];
  defaultValue?: PreferenceScalar;
};

@Injectable()
export class PreferenceRegistry {
  private readonly byKey: ReadonlyMap<string, PreferenceDefinition>;

  constructor(
    @Inject(LEARNING_PREFERENCE_DEFINITIONS)
    definitions: readonly PreferenceDefinition[],
  ) {
    const entries = definitions.map(
      (definition) => [definition.key, definition] as const,
    );
    if (
      new Set(definitions.map(({ key }) => key)).size !== definitions.length
    ) {
      throw new Error("Learning preference keys must be unique.");
    }
    for (const definition of definitions) {
      if (!definition.key.trim() || !definition.label.trim()) {
        throw new Error("Learning preferences require a key and label.");
      }
      if (
        definition.type === "enum" &&
        (!definition.allowedValues || definition.allowedValues.length === 0)
      ) {
        throw new Error(
          `Enum preference ${definition.key} needs allowed values.`,
        );
      }
      if (
        definition.defaultValue !== undefined &&
        !this.isValidValue(definition, definition.defaultValue)
      ) {
        throw new Error(`Preference ${definition.key} has an invalid default.`);
      }
    }
    this.byKey = new Map(entries);
  }

  list(): readonly PreferenceDefinition[] {
    return [...this.byKey.values()];
  }

  supportedValue(key: string, value: unknown): PreferenceScalar | undefined {
    const definition = this.byKey.get(key);
    return definition && this.isValidValue(definition, value)
      ? value
      : undefined;
  }

  validatePatch(
    values: Readonly<Record<string, unknown>>,
  ): Record<string, PreferenceScalar> {
    const invalidKeys: string[] = [];
    const validated: Record<string, PreferenceScalar> = {};

    for (const [key, value] of Object.entries(values)) {
      const definition = this.byKey.get(key);
      if (!definition || !this.isValidValue(definition, value)) {
        invalidKeys.push(key);
        continue;
      }
      validated[key] = value;
    }

    if (invalidKeys.length > 0) {
      throw new BadRequestException({
        code: "VALIDATION_FAILED",
        fields: {
          preferences: `Unsupported preference keys or values: ${invalidKeys.join(", ")}.`,
        },
      });
    }
    return validated;
  }

  private isValidValue(
    definition: PreferenceDefinition,
    value: unknown,
  ): value is PreferenceScalar {
    const typeMatches =
      (definition.type === "string" && typeof value === "string") ||
      (definition.type === "number" &&
        typeof value === "number" &&
        Number.isFinite(value)) ||
      (definition.type === "boolean" && typeof value === "boolean") ||
      (definition.type === "enum" && typeof value === "string");
    if (!typeMatches) return false;
    return (
      !definition.allowedValues || definition.allowedValues.includes(value)
    );
  }
}

export const V1_LEARNING_PREFERENCES: readonly PreferenceDefinition[] = [];
