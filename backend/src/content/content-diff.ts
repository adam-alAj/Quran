import { canonicalJson } from "./quran-source-import.service.js";

export type PayloadChangeKind = "added" | "removed" | "changed";

export type PayloadChange = {
  path: string;
  kind: PayloadChangeKind;
  before: unknown;
  after: unknown;
};

export function diffContentPayloads(
  before: unknown,
  after: unknown,
): PayloadChange[] {
  const changes: PayloadChange[] = [];
  walk(before, after, "", changes);
  return changes;
}

function walk(
  before: unknown,
  after: unknown,
  path: string,
  changes: PayloadChange[],
): void {
  if (canonicalJson(before) === canonicalJson(after)) return;
  if (isPlainObject(before) && isPlainObject(after)) {
    const keys = [
      ...new Set([...Object.keys(before), ...Object.keys(after)]),
    ].sort((left, right) => left.localeCompare(right));
    for (const key of keys) {
      walk(before[key], after[key], path ? `${path}.${key}` : key, changes);
    }
    return;
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    const length = Math.max(before.length, after.length);
    for (let index = 0; index < length; index += 1) {
      walk(
        index < before.length ? before[index] : undefined,
        index < after.length ? after[index] : undefined,
        `${path}[${index}]`,
        changes,
      );
    }
    return;
  }
  if (before === undefined) {
    changes.push({
      path,
      kind: "added",
      before: null,
      after: after ?? null,
    });
  } else if (after === undefined) {
    changes.push({
      path,
      kind: "removed",
      before: before ?? null,
      after: null,
    });
  } else {
    changes.push({
      path,
      kind: "changed",
      before: before ?? null,
      after: after ?? null,
    });
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
