import type { ExtractedPhrase, Signal } from "./types";

// Finds every place where a pattern appears in the text (ignores capital letters).
export function findPattern(
  text: string,
  pattern: string,
  category: string,
  signal: Signal = "positive"
): ExtractedPhrase[] {
  const results: ExtractedPhrase[] = [];
  for (const match of text.matchAll(new RegExp(pattern, "gi"))) {
    results.push({
      phrase: match[0],
      category,
      startIndex: match.index!,
      endIndex: match.index! + match[0].length,
      signal,
    });
  }
  return results;
}
