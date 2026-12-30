import { describe, expect, it } from "vitest";
import type { ContentVersionState } from "../generated/prisma/client.js";
import {
  ALLOWED_CONTENT_TRANSITIONS,
  assertContentTransition,
  canTransitionContentState,
} from "./content-workflow.service.js";
import { diffContentPayloads } from "./content-diff.js";

const STATES: ContentVersionState[] = [
  "DRAFT",
  "UNDER_REVIEW",
  "APPROVED",
  "PUBLISHED",
];

describe("content lifecycle state machine", () => {
  it("US-053-AC3 allows only the approved transition pairs", () => {
    const allowed = new Set([
      "DRAFT->UNDER_REVIEW",
      "UNDER_REVIEW->APPROVED",
      "UNDER_REVIEW->DRAFT",
      "APPROVED->PUBLISHED",
    ]);
    for (const from of STATES) {
      for (const to of STATES) {
        const key = `${from}->${to}`;
        expect(canTransitionContentState(from, to), key).toBe(allowed.has(key));
        if (allowed.has(key)) {
          expect(() => assertContentTransition(from, to)).not.toThrow();
        } else {
          expect(() => assertContentTransition(from, to), key).toThrow();
        }
      }
    }
  });

  it("has an explicit transition list for every state", () => {
    for (const state of STATES) {
      expect(Array.isArray(ALLOWED_CONTENT_TRANSITIONS[state])).toBe(true);
    }
    expect(ALLOWED_CONTENT_TRANSITIONS.PUBLISHED).toEqual([]);
  });

  it("lists structural payload changes with stable paths", () => {
    const changes = diffContentPayloads(
      {
        titleAr: "Synthetic old",
        objectives: ["A"],
        blocks: [{ id: "b1", type: "EXPLANATION", textAr: "Old" }],
      },
      {
        titleAr: "Synthetic new",
        objectives: ["A", "B"],
        blocks: [{ id: "b1", type: "EXPLANATION", textAr: "New" }],
      },
    );
    expect(changes).toEqual(
      expect.arrayContaining([
        {
          path: "titleAr",
          kind: "changed",
          before: "Synthetic old",
          after: "Synthetic new",
        },
        {
          path: "objectives[1]",
          kind: "added",
          before: null,
          after: "B",
        },
        {
          path: "blocks[0].textAr",
          kind: "changed",
          before: "Old",
          after: "New",
        },
      ]),
    );
  });
});
