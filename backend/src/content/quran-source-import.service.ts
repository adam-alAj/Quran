import { createHash } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from "@nestjs/common";
import { DatabaseService } from "../database/database.service.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import type { QuranSourceManifestDto } from "./content.dto.js";

@Injectable()
export class QuranSourceImportService {
  constructor(private readonly database: DatabaseService) {}

  async import(user: AuthenticatedUser, manifest: QuranSourceManifestDto) {
    const data = this.validate(manifest);
    const existing = await this.database.client.quranSource.findUnique({
      where: { sourceKey: data.sourceKey },
      include: { _count: { select: { verses: true } } },
    });
    if (existing) {
      if (existing.checksum !== data.checksum) {
        throw new ConflictException(
          "An imported source key cannot be overwritten.",
        );
      }
      return {
        sourceId: existing.id,
        verseCount: existing._count.verses,
        checksum: existing.checksum,
        idempotent: true,
      };
    }
    const checksumOwner = await this.database.client.quranSource.findUnique({
      where: { checksum: data.checksum },
      select: { id: true },
    });
    if (checksumOwner) {
      throw new ConflictException(
        "This source checksum is already registered.",
      );
    }
    return this.database.client.$transaction(async (tx) => {
      const source = await tx.quranSource.create({
        data: {
          sourceKey: data.sourceKey,
          name: data.name,
          edition: data.edition,
          riwayah: data.riwayah,
          checksum: data.checksum,
          approvalRef: data.approvalRef,
        },
      });
      await tx.quranVerse.createMany({
        data: data.verses.map((verse) => ({ ...verse, sourceId: source.id })),
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "quran.source.imported",
          entityType: "quran_source",
          entityId: source.id,
          data: {
            sourceKey: source.sourceKey,
            checksum: source.checksum,
            verseCount: data.verses.length,
            approvalRef: source.approvalRef,
          },
        },
      });
      return {
        sourceId: source.id,
        verseCount: data.verses.length,
        checksum: source.checksum,
        idempotent: false,
      };
    });
  }

  validate(manifest: QuranSourceManifestDto) {
    if (!manifest.sourceKey.trim() || !manifest.approvalRef.trim()) {
      throw new BadRequestException(
        "A stable source key and approval reference are required.",
      );
    }
    if (!/^[a-f0-9]{64}$/i.test(manifest.checksum)) {
      throw new BadRequestException(
        "Source checksum must be a SHA-256 hex value.",
      );
    }
    const seen = new Set<string>();
    for (const verse of manifest.verses) {
      if (!verse.text.length || !/^[a-f0-9]{64}$/i.test(verse.textSha256)) {
        throw new BadRequestException(
          "Every imported verse needs exact text and a SHA-256 hash.",
        );
      }
      const actual = createHash("sha256")
        .update(verse.text, "utf8")
        .digest("hex");
      if (actual !== verse.textSha256.toLowerCase()) {
        throw new BadRequestException(
          "An imported verse does not match its supplied hash.",
        );
      }
      const key = `${verse.surahNo}:${verse.ayahNo}`;
      if (seen.has(key))
        throw new BadRequestException(
          "Duplicate verse coordinates are not allowed.",
        );
      seen.add(key);
      if (verse.surahNo > 114 || verse.ayahNo > 286) {
        throw new BadRequestException(
          "Verse coordinates are outside supported Quran limits.",
        );
      }
    }
    const checksumPayload = {
      sourceKey: manifest.sourceKey,
      name: manifest.name,
      edition: manifest.edition,
      riwayah: manifest.riwayah,
      approvalRef: manifest.approvalRef,
      verses: manifest.verses,
    };
    const expected = createHash("sha256")
      .update(canonicalJson(checksumPayload), "utf8")
      .digest("hex");
    if (expected !== manifest.checksum.toLowerCase()) {
      throw new BadRequestException(
        "Source manifest checksum does not match its contents.",
      );
    }
    return {
      sourceKey: manifest.sourceKey.trim(),
      name: manifest.name.trim(),
      edition: manifest.edition.trim(),
      riwayah: manifest.riwayah.trim(),
      approvalRef: manifest.approvalRef.trim(),
      checksum: manifest.checksum.toLowerCase(),
      verses: manifest.verses.map((verse) => ({
        surahNo: verse.surahNo,
        surahNameAr: verse.surahNameAr,
        ayahNo: verse.ayahNo,
        text: verse.text,
        textSha256: verse.textSha256.toLowerCase(),
      })),
    };
  }
}

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
