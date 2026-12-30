export function graphemeCodePointBoundaries(text: string): Set<number> {
  const boundaries = new Set<number>([0]);
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  let offset = 0;
  for (const segment of segmenter.segment(text)) {
    offset += [...segment.segment].length;
    boundaries.add(offset);
  }
  return boundaries;
}

export function isGraphemeAlignedSpan(
  text: string,
  startCp: number,
  endCp: number,
): boolean {
  if (
    !Number.isInteger(startCp) ||
    !Number.isInteger(endCp) ||
    startCp < 0 ||
    endCp <= startCp
  )
    return false;
  const boundaries = graphemeCodePointBoundaries(text);
  return boundaries.has(startCp) && boundaries.has(endCp);
}
