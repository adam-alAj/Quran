import { BadRequestException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DatabaseService } from "../database/database.service.js";
import {
  PreferenceRegistry,
  type PreferenceDefinition,
} from "./preference-registry.js";
import { UserProfileService } from "./user-profile.service.js";

const preference: PreferenceDefinition = {
  key: "studyMode",
  label: "Synthetic study mode",
  type: "enum",
  allowedValues: ["guided", "independent"],
  defaultValue: "guided",
};

describe("UserProfileService", () => {
  let service: UserProfileService;
  let savedProfile: { displayName: string | null; preferences: object } | null;
  let transaction: ReturnType<typeof createDatabaseDouble>;
  let database: DatabaseService;

  beforeEach(() => {
    savedProfile = null;
    transaction = createDatabaseDouble(
      () => savedProfile,
      (value) => {
        savedProfile = value;
      },
    );
    database = transaction as unknown as DatabaseService;
    service = new UserProfileService(
      database,
      new PreferenceRegistry([preference]),
    );
  });

  it("US-005-AC2 returns empty supported fields and stores only display name", async () => {
    expect(await service.getProfile("learner-1")).toEqual({
      email: "learner@example.test",
      displayName: null,
    });
    expect(
      await service.patchProfile("learner-1", " Synthetic Learner "),
    ).toEqual({
      email: "learner@example.test",
      displayName: "Synthetic Learner",
    });
    expect(savedProfile?.displayName).toBe("Synthetic Learner");
  });

  it("US-006-AC2 persists configured test preferences through the database transaction", async () => {
    const result = await service.patchPreferences("learner-1", {
      studyMode: "independent",
    });
    expect(result.preferences[0]?.value).toBe("independent");
    expect(savedProfile?.preferences).toEqual({ studyMode: "independent" });
  });

  it("US-006-AC3 rejects invalid patches before changing persisted values", async () => {
    await service.patchPreferences("learner-1", { studyMode: "independent" });
    const transactionCount = transaction.client.$transaction.mock.calls.length;

    await expect(
      service.patchPreferences("learner-1", {
        studyMode: "unsupported",
        inventedPreference: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(transaction.client.$transaction).toHaveBeenCalledTimes(
      transactionCount,
    );
    expect(savedProfile?.preferences).toEqual({ studyMode: "independent" });
  });
});

function createDatabaseDouble(
  readProfile: () => { displayName: string | null; preferences: object } | null,
  writeProfile: (value: {
    displayName: string | null;
    preferences: object;
  }) => void,
) {
  const tx = {
    userProfile: {
      findUnique: vi.fn(async () => {
        const value = readProfile();
        return value ? { preferences: value.preferences } : null;
      }),
      upsert: vi.fn(
        async ({
          create,
          update,
        }: {
          create: { displayName?: string | null; preferences?: object };
          update: { displayName?: string | null; preferences?: object };
        }) => {
          const current = readProfile();
          writeProfile({
            displayName:
              update.displayName ??
              create.displayName ??
              current?.displayName ??
              null,
            preferences:
              update.preferences ??
              create.preferences ??
              current?.preferences ??
              {},
          });
          return {};
        },
      ),
    },
  };
  return {
    client: {
      user: {
        findUnique: vi.fn(async () => ({
          email: "learner@example.test",
          id: "learner-1",
        })),
      },
      userProfile: tx.userProfile,
      $transaction: vi.fn(
        async <T>(callback: (value: typeof tx) => Promise<T>) => callback(tx),
      ),
    },
  };
}
