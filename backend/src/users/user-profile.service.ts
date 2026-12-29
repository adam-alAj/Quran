import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";
import {
  PreferenceRegistry,
  type PreferenceScalar,
} from "./preference-registry.js";

export type LearnerProfile = {
  email: string;
  displayName: string | null;
};

export type PreferenceSetting = {
  key: string;
  label: string;
  type: string;
  allowedValues: readonly PreferenceScalar[];
  defaultValue: PreferenceScalar | null;
  value: PreferenceScalar | null;
};

@Injectable()
export class UserProfileService {
  constructor(
    private readonly database: DatabaseService,
    private readonly preferenceRegistry: PreferenceRegistry,
  ) {}

  async getProfile(userId: string): Promise<LearnerProfile> {
    const user = await this.database.client.user.findUnique({
      where: { id: userId },
      select: { email: true, profile: { select: { displayName: true } } },
    });
    if (!user) throw new NotFoundException();
    return {
      email: user.email,
      displayName: user.profile?.displayName ?? null,
    };
  }

  async patchProfile(
    userId: string,
    displayName: string | null | undefined,
  ): Promise<LearnerProfile> {
    const user = await this.database.client.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user) throw new NotFoundException();
    if (displayName !== undefined) {
      const normalizedName = displayName?.trim() || null;
      await this.database.client.userProfile.upsert({
        where: { userId },
        create: { userId, displayName: normalizedName },
        update: { displayName: normalizedName },
      });
      return { email: user.email, displayName: normalizedName };
    }
    return this.getProfile(userId);
  }

  async getPreferences(userId: string): Promise<{
    preferences: PreferenceSetting[];
  }> {
    const user = await this.database.client.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException();
    const profile = await this.database.client.userProfile.findUnique({
      where: { userId },
      select: { preferences: true },
    });
    const stored = this.asPreferenceMap(profile?.preferences);
    return {
      preferences: this.preferenceRegistry.list().map((definition) => ({
        key: definition.key,
        label: definition.label,
        type: definition.type,
        allowedValues: definition.allowedValues ?? [],
        defaultValue: definition.defaultValue ?? null,
        value:
          this.preferenceRegistry.supportedValue(
            definition.key,
            stored[definition.key],
          ) ??
          definition.defaultValue ??
          null,
      })),
    };
  }

  async patchPreferences(
    userId: string,
    input: Readonly<Record<string, unknown>>,
  ): Promise<{ preferences: PreferenceSetting[] }> {
    const user = await this.database.client.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException();
    const validValues = this.preferenceRegistry.validatePatch(input);
    await this.database.client.$transaction(async (transaction) => {
      const current = await transaction.userProfile.findUnique({
        where: { userId },
        select: { preferences: true },
      });
      const merged: Record<string, PreferenceScalar> = {
        ...this.asPreferenceMap(current?.preferences),
        ...validValues,
      };
      await transaction.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          preferences: merged as Prisma.InputJsonObject,
        },
        update: { preferences: merged as Prisma.InputJsonObject },
      });
    });
    return this.getPreferences(userId);
  }

  private asPreferenceMap(
    value: Prisma.JsonValue | undefined,
  ): Record<string, PreferenceScalar> {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, PreferenceScalar] =>
          ["string", "number", "boolean"].includes(typeof entry[1]),
      ),
    );
  }
}
