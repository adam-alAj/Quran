import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  collectPayloadReferences,
  createDefaultPublishCheckRegistry,
  defaultPublishChecks,
  PublishCheckRegistry,
  type PublishCheckContext,
} from "./publish-checks.js";

type StubData = {
  verses?: Array<{ id: string; text: string; textSha256: string }>;
  audio?: Array<{
    id: string;
    provenanceType?: string;
    sha256?: string;
    bytes?: number;
    durationMs?: number;
    mime?: string;
    source?: string;
    rightsRef?: string;
    withdrawnAt?: Date | null;
  }>;
  parents?: Record<
    string,
    {
      id: string;
      hiddenAt: Date | null;
      publishedVersionId: string | null;
      publishedVersion: { state: string } | null;
    }
  >;
  rules?: Array<{
    id: string;
    type: string;
    hiddenAt: Date | null;
    publishedVersionId: string | null;
    publishedVersion: { state: string } | null;
  }>;
  sibling?: { id: string } | null;
};

function stubTx(data: StubData) {
  const verses = data.verses ?? [];
  const audio = data.audio ?? [];
  const rules = data.rules ?? [];
  return {
    quranVerse: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        verses.filter((verse) => where.id.in.includes(verse.id)),
    },
    audioAsset: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        audio
          .filter((asset) => where.id.in.includes(asset.id))
          .map((asset) => ({
            provenanceType: "HUMAN_RECORDING",
            sha256: "a".repeat(64),
            bytes: 100,
            durationMs: 1000,
            mime: "audio/mp4",
            source: "synthetic source",
            rightsRef: "synthetic rights",
            withdrawnAt: null,
            ...asset,
          })),
    },
    contentItem: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        data.parents?.[where.id] ?? null,
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        rules.filter(
          (rule) =>
            where.id.in.includes(rule.id) &&
            (rule.type ?? "TAJWEED_RULE") === "TAJWEED_RULE",
        ),
      findFirst: async () => data.sibling ?? null,
    },
  } as unknown as PublishCheckContext["tx"];
}

function context(
  payload: Record<string, unknown>,
  overrides: Partial<PublishCheckContext["item"]> = {},
  data: StubData = {},
): PublishCheckContext {
  return {
    tx: stubTx(data),
    item: {
      id: "item-1",
      type: "LESSON",
      parentId: "topic-1",
      position: 1,
      hiddenAt: null,
      publishedVersionId: null,
      ...overrides,
    },
    version: {
      id: "version-1",
      itemId: "item-1",
      state: "APPROVED",
      payload: payload as PublishCheckContext["version"]["payload"],
      contentHash: "a".repeat(64),
    },
    payload,
  };
}

const verseText = "بَت";
const verse = {
  id: "verse-1",
  text: verseText,
  textSha256: createHash("sha256").update(verseText, "utf8").digest("hex"),
};

function baseLessonPayload(): Record<string, unknown> {
  return {
    titleAr: "Synthetic lesson",
    examples: [
      {
        id: "e1",
        verseIds: ["verse-1"],
        verseHashes: [verse.textSha256],
        audioAssetIds: ["audio-1"],
        annotations: [
          {
            id: "a1",
            verseId: "verse-1",
            startCp: 0,
            endCp: 2,
            ruleId: "rule-1",
            explanationAr: "Synthetic explanation",
          },
        ],
      },
    ],
    resources: [
      {
        id: "r1",
        labelAr: "Synthetic reference",
        url: "https://example.com/reference",
        rightsStatus: "synthetic",
      },
    ],
  };
}

function healthyData(): StubData {
  return {
    verses: [verse],
    audio: [{ id: "audio-1" }],
    parents: {
      "topic-1": {
        id: "topic-1",
        hiddenAt: null,
        publishedVersionId: "published-topic",
        publishedVersion: { state: "PUBLISHED" },
      },
    },
    rules: [
      {
        id: "rule-1",
        type: "TAJWEED_RULE",
        hiddenAt: null,
        publishedVersionId: "published-rule",
        publishedVersion: { state: "PUBLISHED" },
      },
    ],
    sibling: null,
  };
}

async function failedChecks(
  ctx: PublishCheckContext,
  names: string[],
): Promise<string[]> {
  const failures = [];
  for (const check of defaultPublishChecks().filter((entry) =>
    names.includes(entry.name),
  )) {
    failures.push(...(await check.run(ctx)));
  }
  return failures.map((failure) => failure.check);
}

describe("publication check registry", () => {
  it("registers, lists, rejects duplicates and unregisters checks", () => {
    const registry = new PublishCheckRegistry();
    const noop = { name: "always-pass", run: async () => [] };
    registry.register(noop);
    expect(registry.names()).toEqual(["always-pass"]);
    expect(() => registry.register(noop)).toThrow(/already registered/);
    expect(registry.unregister("always-pass")).toBe(true);
    expect(registry.unregister("always-pass")).toBe(false);
    expect(registry.names()).toEqual([]);
  });

  it("collects referenced verse, audio, rule and annotation identifiers", () => {
    const references = collectPayloadReferences(baseLessonPayload());
    expect(references.verseIds).toEqual(["verse-1"]);
    expect(references.audioAssetIds).toEqual(["audio-1"]);
    expect(references.annotationRuleIds).toEqual(["rule-1"]);
    expect(references.annotations).toHaveLength(1);
  });

  it("registers all seven required checks by default", () => {
    expect(createDefaultPublishCheckRegistry().names()).toEqual([
      "verse-integrity",
      "human-provenance",
      "rights-reference",
      "non-withdrawn-audio",
      "valid-spans",
      "published-parent-and-rules",
      "unique-sibling-position",
    ]);
  });

  it("passes a valid payload through every default check", async () => {
    const registry = createDefaultPublishCheckRegistry();
    expect(
      await registry.run(context(baseLessonPayload(), {}, healthyData())),
    ).toEqual([]);
  });

  it("flags verse integrity failures", async () => {
    const payload = baseLessonPayload();
    const data = healthyData();
    data.verses = [{ ...verse, textSha256: "0".repeat(64) }];
    const failures = await failedChecks(context(payload, {}, data), [
      "verse-integrity",
    ]);
    expect(failures).toEqual(["verse-integrity", "verse-integrity"]);
  });

  it("flags non-human or incomplete audio provenance", async () => {
    const data = healthyData();
    data.audio = [{ id: "audio-1", provenanceType: "SYNTHETIC" }];
    const failures = await failedChecks(
      context(baseLessonPayload(), {}, data),
      ["human-provenance"],
    );
    expect(failures).toEqual(["human-provenance"]);
  });

  it("flags missing audio rights reference and unsafe resource URLs", async () => {
    const payload = baseLessonPayload();
    payload.resources = [
      {
        id: "r1",
        labelAr: "Synthetic reference",
        url: "http://example.com/reference",
        rightsStatus: "",
      },
    ];
    const data = healthyData();
    data.audio = [{ id: "audio-1", rightsRef: "  " }];
    const failures = await failedChecks(context(payload, {}, data), [
      "rights-reference",
    ]);
    expect(failures.length).toBeGreaterThanOrEqual(3);
  });

  it("flags withdrawn audio", async () => {
    const data = healthyData();
    data.audio = [{ id: "audio-1", withdrawnAt: new Date() }];
    const failures = await failedChecks(
      context(baseLessonPayload(), {}, data),
      ["non-withdrawn-audio"],
    );
    expect(failures).toEqual(["non-withdrawn-audio"]);
  });

  it("flags spans outside the verse or inside a grapheme", async () => {
    const payload = baseLessonPayload();
    const examples = payload.examples as Array<Record<string, unknown>>;
    const annotations = examples[0]?.annotations as Array<
      Record<string, unknown>
    >;
    const annotation = annotations[0];
    if (!annotation) throw new Error("Fixture annotation is missing.");
    annotation.startCp = 0;
    annotation.endCp = 99;
    const data = healthyData();
    expect(
      await failedChecks(context(payload, {}, data), ["valid-spans"]),
    ).toEqual(["valid-spans"]);

    annotation.endCp = 1;
    // "بَت" has a base letter and combining mark; offset 1 splits the grapheme.
    expect(
      await failedChecks(context(payload, {}, data), ["valid-spans"]),
    ).toEqual(["valid-spans"]);
  });

  it("flags an unpublished parent or referenced rule", async () => {
    const data = healthyData();
    data.parents = {
      "topic-1": {
        id: "topic-1",
        hiddenAt: new Date(),
        publishedVersionId: "published-topic",
        publishedVersion: { state: "PUBLISHED" },
      },
    };
    data.rules = [
      {
        id: "rule-1",
        type: "TAJWEED_RULE",
        hiddenAt: null,
        publishedVersionId: null,
        publishedVersion: null,
      },
    ];
    const failures = await failedChecks(
      context(baseLessonPayload(), {}, data),
      ["published-parent-and-rules"],
    );
    expect(failures).toEqual([
      "published-parent-and-rules",
      "published-parent-and-rules",
    ]);
  });

  it("flags a duplicate sibling position", async () => {
    const data = healthyData();
    data.sibling = { id: "sibling-1" };
    const failures = await failedChecks(
      context(baseLessonPayload(), {}, data),
      ["unique-sibling-position"],
    );
    expect(failures).toEqual(["unique-sibling-position"]);
  });
});
