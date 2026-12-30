import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isGraphemeAlignedSpan } from "./highlight-contract.js";

type HighlightVectors = {
  vectors: Array<{
    text: string;
    codePointCount: number;
    validSpans: Array<[number, number]>;
    invalidSpans: Array<[number, number]>;
  }>;
};

const vectors = JSON.parse(
  readFileSync(
    new URL("../../../docs/contracts/highlight-vectors.json", import.meta.url),
    "utf8",
  ),
) as HighlightVectors;

describe("shared annotation highlight vectors", () => {
  for (const vector of vectors.vectors) {
    it(`US-052-AC2 accepts grapheme-safe spans and rejects splits (${vector.codePointCount} code points)`, () => {
      expect([...vector.text].length).toBe(vector.codePointCount);
      for (const [start, end] of vector.validSpans) {
        expect(isGraphemeAlignedSpan(vector.text, start, end)).toBe(true);
      }
      for (const [start, end] of vector.invalidSpans) {
        expect(isGraphemeAlignedSpan(vector.text, start, end)).toBe(false);
      }
    });
  }
});
