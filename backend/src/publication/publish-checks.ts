import { createHash } from "node:crypto";
import type {
  ContentItemType,
  ContentVersionState,
  Prisma,
} from "../generated/prisma/client.js";
import { graphemeCodePointBoundaries } from "../content/highlight-contract.js";

export type JsonObject = Record<string, unknown>;

export type PublishCheckContext = {
  tx: Prisma.TransactionClient;
  item: {
    id: string;
    type: ContentItemType;
    parentId: string | null;
    position: number;
    hiddenAt: Date | null;
    publishedVersionId: string | null;
  };
  version: {
    id: string;
    itemId: string;
    state: ContentVersionState;
    payload: Prisma.JsonValue;
    contentHash: string;
  };
  payload: JsonObject;
};

export type PublishCheckFailure = {
  check: string;
  message: string;
  [key: string]: unknown;
};

export type PublishCheck = {
  name: string;
  run(context: PublishCheckContext): Promise<PublishCheckFailure[]>;
};

export class PublishCheckRegistry {
  private readonly checks: PublishCheck[] = [];

  constructor(checks: PublishCheck[] = []) {
    for (const check of checks) this.register(check);
  }

  register(check: PublishCheck): this {
    if (!check.name || !check.name.trim()) {
      throw new Error("A publish check needs a name.");
    }
    if (this.checks.some((existing) => existing.name === check.name)) {
      throw new Error(`Publish check already registered: ${check.name}`);
    }
    this.checks.push(check);
    return this;
  }

  unregister(name: string): boolean {
    const index = this.checks.findIndex((check) => check.name === name);
    if (index < 0) return false;
    this.checks.splice(index, 1);
    return true;
  }

  names(): string[] {
    return this.checks.map((check) => check.name);
  }

  async run(context: PublishCheckContext): Promise<PublishCheckFailure[]> {
    const failures: PublishCheckFailure[] = [];
    for (const check of this.checks) {
      const result = await check.run(context);
      failures.push(
        ...result.map((failure) => ({ ...failure, check: check.name })),
      );
    }
    return failures;
  }
}

type CollectedReferences = {
  verseIds: string[];
  verseHashPairs: Array<{ verseId: string; expectedHash: string | null }>;
  audioAssetIds: string[];
  annotationRuleIds: string[];
  annotations: Array<{
    verseId: string;
    startCp: unknown;
    endCp: unknown;
    ruleId: string;
  }>;
};

export function collectPayloadReferences(
  payload: JsonObject,
): CollectedReferences {
  const verseIds = new Set<string>();
  const verseHashPairs: CollectedReferences["verseHashPairs"] = [];
  const audioAssetIds = new Set<string>();
  const annotationRuleIds = new Set<string>();
  const annotations: CollectedReferences["annotations"] = [];

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object") return;
    const object = value as JsonObject;
    if (Array.isArray(object.verseIds)) {
      const hashes = Array.isArray(object.verseHashes)
        ? object.verseHashes
        : undefined;
      object.verseIds.forEach((id, index) => {
        if (typeof id !== "string") return;
        verseIds.add(id);
        verseHashPairs.push({
          verseId: id,
          expectedHash:
            hashes && typeof hashes[index] === "string"
              ? (hashes[index] as string)
              : null,
        });
      });
    }
    if (Array.isArray(object.audioAssetIds)) {
      for (const id of object.audioAssetIds) {
        if (typeof id === "string") audioAssetIds.add(id);
      }
    }
    if (Array.isArray(object.annotations)) {
      for (const annotation of object.annotations) {
        if (
          !annotation ||
          typeof annotation !== "object" ||
          Array.isArray(annotation)
        ) {
          continue;
        }
        const value = annotation as JsonObject;
        const verseId = typeof value.verseId === "string" ? value.verseId : "";
        const ruleId = typeof value.ruleId === "string" ? value.ruleId : "";
        if (verseId) verseIds.add(verseId);
        if (ruleId) annotationRuleIds.add(ruleId);
        annotations.push({
          verseId,
          startCp: value.startCp,
          endCp: value.endCp,
          ruleId,
        });
      }
    }
    Object.values(object).forEach(visit);
  };
  visit(payload);

  return {
    verseIds: [...verseIds],
    verseHashPairs,
    audioAssetIds: [...audioAssetIds],
    annotationRuleIds: [...annotationRuleIds],
    annotations,
  };
}

const verseIntegrityCheck: PublishCheck = {
  name: "verse-integrity",
  async run({ tx, payload }) {
    const references = collectPayloadReferences(payload);
    const failures: PublishCheckFailure[] = [];
    const verses = references.verseIds.length
      ? await tx.quranVerse.findMany({
          where: { id: { in: references.verseIds } },
          select: { id: true, text: true, textSha256: true },
        })
      : [];
    const byId = new Map(verses.map((verse) => [verse.id, verse]));
    for (const verseId of references.verseIds) {
      if (!byId.has(verseId)) {
        failures.push({
          check: "verse-integrity",
          message: "A referenced verse does not exist.",
          verseId,
        });
      }
    }
    for (const pair of references.verseHashPairs) {
      const verse = byId.get(pair.verseId);
      if (!verse) continue;
      if (
        pair.expectedHash !== null &&
        pair.expectedHash !== verse.textSha256
      ) {
        failures.push({
          check: "verse-integrity",
          message: "A referenced verse hash does not match the imported text.",
          verseId: pair.verseId,
        });
      }
      const computed = sha256Hex(verse.text);
      if (computed !== verse.textSha256) {
        failures.push({
          check: "verse-integrity",
          message: "An imported verse text does not match its stored hash.",
          verseId: pair.verseId,
        });
      }
    }
    return failures;
  },
};

const humanProvenanceCheck: PublishCheck = {
  name: "human-provenance",
  async run({ tx, payload }) {
    const { audioAssetIds } = collectPayloadReferences(payload);
    if (!audioAssetIds.length) return [];
    const assets = await tx.audioAsset.findMany({
      where: { id: { in: audioAssetIds } },
      select: {
        id: true,
        provenanceType: true,
        sha256: true,
        bytes: true,
        durationMs: true,
        mime: true,
      },
    });
    const byId = new Map(assets.map((asset) => [asset.id, asset]));
    const failures: PublishCheckFailure[] = [];
    for (const id of audioAssetIds) {
      const asset = byId.get(id);
      if (!asset) {
        failures.push({
          check: "human-provenance",
          message: "A referenced audio asset does not exist.",
          audioAssetId: id,
        });
        continue;
      }
      if (
        asset.provenanceType !== "HUMAN_RECORDING" ||
        !asset.sha256.trim() ||
        !asset.bytes ||
        !asset.durationMs ||
        !asset.mime.trim()
      ) {
        failures.push({
          check: "human-provenance",
          message: "Audio must be a verified human recording with metadata.",
          audioAssetId: id,
        });
      }
    }
    return failures;
  },
};

const rightsReferenceCheck: PublishCheck = {
  name: "rights-reference",
  async run({ tx, payload }) {
    const { audioAssetIds } = collectPayloadReferences(payload);
    const failures: PublishCheckFailure[] = [];
    if (audioAssetIds.length) {
      const assets = await tx.audioAsset.findMany({
        where: { id: { in: audioAssetIds } },
        select: { id: true, source: true, rightsRef: true },
      });
      const byId = new Map(assets.map((asset) => [asset.id, asset]));
      for (const id of audioAssetIds) {
        const asset = byId.get(id);
        if (!asset) {
          failures.push({
            check: "rights-reference",
            message: "A referenced audio asset does not exist.",
            audioAssetId: id,
          });
          continue;
        }
        if (!asset.source.trim() || !asset.rightsRef.trim()) {
          failures.push({
            check: "rights-reference",
            message: "Audio requires a source and a rights reference.",
            audioAssetId: id,
          });
        }
      }
    }
    const resources = Array.isArray(payload.resources) ? payload.resources : [];
    for (const [index, resource] of resources.entries()) {
      if (
        !resource ||
        typeof resource !== "object" ||
        Array.isArray(resource)
      ) {
        failures.push({
          check: "rights-reference",
          message: "Each resource must record its rights metadata.",
          resourceIndex: index,
        });
        continue;
      }
      const record = resource as JsonObject;
      for (const field of ["labelAr", "url", "rightsStatus"]) {
        if (
          typeof record[field] !== "string" ||
          !(record[field] as string).trim()
        ) {
          failures.push({
            check: "rights-reference",
            message: `A resource is missing ${field}.`,
            resourceIndex: index,
          });
        }
      }
      if (typeof record.url === "string") {
        try {
          if (new URL(record.url).protocol !== "https:") {
            failures.push({
              check: "rights-reference",
              message: "Resource URLs must use HTTPS.",
              resourceIndex: index,
            });
          }
        } catch {
          failures.push({
            check: "rights-reference",
            message: "A resource URL is invalid.",
            resourceIndex: index,
          });
        }
      }
    }
    return failures;
  },
};

const nonWithdrawnAudioCheck: PublishCheck = {
  name: "non-withdrawn-audio",
  async run({ tx, payload }) {
    const { audioAssetIds } = collectPayloadReferences(payload);
    if (!audioAssetIds.length) return [];
    const assets = await tx.audioAsset.findMany({
      where: { id: { in: audioAssetIds } },
      select: { id: true, withdrawnAt: true },
    });
    return assets
      .filter((asset) => asset.withdrawnAt !== null)
      .map((asset) => ({
        check: "non-withdrawn-audio",
        message: "A referenced audio asset has been withdrawn.",
        audioAssetId: asset.id,
      }));
  },
};

const validSpansCheck: PublishCheck = {
  name: "valid-spans",
  async run({ tx, payload }) {
    const references = collectPayloadReferences(payload);
    if (!references.annotations.length) return [];
    const verses = references.verseIds.length
      ? await tx.quranVerse.findMany({
          where: { id: { in: references.verseIds } },
          select: { id: true, text: true },
        })
      : [];
    const byId = new Map(verses.map((verse) => [verse.id, verse]));
    const failures: PublishCheckFailure[] = [];
    for (const [index, annotation] of references.annotations.entries()) {
      const verse = byId.get(annotation.verseId);
      if (!verse) {
        failures.push({
          check: "valid-spans",
          message: "An annotation refers to a missing verse.",
          annotationIndex: index,
        });
        continue;
      }
      const { startCp, endCp } = annotation;
      if (!Number.isInteger(startCp) || !Number.isInteger(endCp)) {
        failures.push({
          check: "valid-spans",
          message: "Annotation offsets must be integer code points.",
          annotationIndex: index,
        });
        continue;
      }
      const codePoints = [...verse.text];
      const boundaries = graphemeCodePointBoundaries(verse.text);
      const start = startCp as number;
      const end = endCp as number;
      if (
        start < 0 ||
        end <= start ||
        end > codePoints.length ||
        !boundaries.has(start) ||
        !boundaries.has(end)
      ) {
        failures.push({
          check: "valid-spans",
          message:
            "An annotation span is outside the verse or splits a grapheme.",
          annotationIndex: index,
        });
      }
    }
    return failures;
  },
};

const publishedParentAndRulesCheck: PublishCheck = {
  name: "published-parent-and-rules",
  async run({ tx, item, payload }) {
    const failures: PublishCheckFailure[] = [];
    if (item.parentId) {
      const parent = await tx.contentItem.findUnique({
        where: { id: item.parentId },
        include: { publishedVersion: { select: { state: true } } },
      });
      if (
        !parent ||
        parent.hiddenAt !== null ||
        !parent.publishedVersionId ||
        parent.publishedVersion?.state !== "PUBLISHED"
      ) {
        failures.push({
          check: "published-parent-and-rules",
          message: "The parent item must be published and visible.",
          parentId: item.parentId,
        });
      }
    }
    const { annotationRuleIds } = collectPayloadReferences(payload);
    if (annotationRuleIds.length) {
      const rules = await tx.contentItem.findMany({
        where: { id: { in: annotationRuleIds }, type: "TAJWEED_RULE" },
        include: { publishedVersion: { select: { state: true } } },
      });
      const byId = new Map(rules.map((rule) => [rule.id, rule]));
      for (const ruleId of annotationRuleIds) {
        const rule = byId.get(ruleId);
        if (
          !rule ||
          rule.hiddenAt !== null ||
          !rule.publishedVersionId ||
          rule.publishedVersion?.state !== "PUBLISHED"
        ) {
          failures.push({
            check: "published-parent-and-rules",
            message: "A referenced Tajweed rule must be published and visible.",
            ruleId,
          });
        }
      }
    }
    return failures;
  },
};

const uniqueSiblingPositionCheck: PublishCheck = {
  name: "unique-sibling-position",
  async run({ tx, item }) {
    const sibling = await tx.contentItem.findFirst({
      where: {
        id: { not: item.id },
        type: item.type,
        parentId: item.parentId,
        position: item.position,
      },
      select: { id: true },
    });
    if (!sibling) return [];
    return [
      {
        check: "unique-sibling-position",
        message: "Another sibling already uses this sequence position.",
        siblingId: sibling.id,
      },
    ];
  },
};

export function defaultPublishChecks(): PublishCheck[] {
  return [
    verseIntegrityCheck,
    humanProvenanceCheck,
    rightsReferenceCheck,
    nonWithdrawnAudioCheck,
    validSpansCheck,
    publishedParentAndRulesCheck,
    uniqueSiblingPositionCheck,
  ];
}

export function createDefaultPublishCheckRegistry(): PublishCheckRegistry {
  return new PublishCheckRegistry(defaultPublishChecks());
}

function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
