import { findPattern } from "./patternMatcher";
import type { ExtractedPhrase, Signal } from "./types";

// Finds whole words from a list, including simple plurals.
export function findWords(
  text: string,
  words: string[],
  category: string,
  signal: Signal = "positive"
): ExtractedPhrase[] {
  return words.flatMap((word) => {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const shape = /[^aeiou]y$/i.test(safe)
      ? `${safe.slice(0, -1)}(y|ies)` // gallery, galleries
      : `${safe}(s|es)?`; // form, forms
    return findPattern(text, `\\b${shape}\\b`, category, signal);
  });
}
