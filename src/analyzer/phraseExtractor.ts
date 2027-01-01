import features from "../data/rules/features.json";
import vagueTerms from "../data/rules/vagueTerms.json";
import deadlines from "../data/rules/deadlinePatterns.json";
import responsibilities from "../data/rules/responsibilityPatterns.json";
import constraints from "../data/rules/constraintPatterns.json";
import deliverables from "../data/rules/deliverables.json";
import cues from "../data/rules/cueWords.json";

import { findPattern } from "./patternMatcher";
import { findWords } from "./vocabularyMatcher";

import type {
  ExtractedPhrase as MatchedPhrase,
  Signal
} from "./types";
import type { ExtractedPhrase as CoreExtractedPhrase } from "../types";

const any = (list: string[]) => new RegExp(list.join("|"), "i");

// Finds the clause surrounding a matched phrase.
function clauseAround(text: string, position: number) {
  let start = 0;

  for (const gap of text.matchAll(
    new RegExp(cues.clauseBreak.join("|"), "gi")
  )) {
    if (gap.index! >= position) {
      return { start, end: gap.index! };
    }

    start = gap.index! + gap[0].length;
  }

  return { start, end: text.length };
}

// Determines the contextual signal of an extracted phrase.
function signalFor(text: string, item: MatchedPhrase): Signal {
  const { start, end } = clauseAround(text, item.startIndex);

  const before = text.slice(start, item.startIndex);
  const after = text.slice(item.endIndex, end);
  const clause = text.slice(start, end);

  if (
    any(cues.negativeBefore).test(before) ||
    any(cues.negativeAfter).test(after)
  ) {
    return "negative";
  }

  if (any(cues.uncertain).test(clause)) {
    return "tentative";
  }

  if (
    /\b(book|booking|reserve|reservation)\b/i.test(item.phrase) &&
    !/\b(directly|online|callback|request form|calendar|instant|specific time)\b/i.test(
      clause
    )
  ) {
    return "ambiguous";
  }

  return item.signal;
}

// Keeps the earlier or longer match when two matches overlap.
function removeOverlaps(items: MatchedPhrase[]): MatchedPhrase[] {
  let lastEnd = 0;

  return items
    .sort(
      (a, b) =>
        a.startIndex - b.startIndex || b.endIndex - a.endIndex
    )
    .filter((item) => {
      if (item.startIndex < lastEnd) {
        return false;
      }

      lastEnd = item.endIndex;
      return true;
    });
}

// Extracts phrases and assigns contextual signals.
export function extractPhrases(request: string): CoreExtractedPhrase[] {
  const items = removeOverlaps([
    ...Object.entries(features).flatMap(([category, words]) =>
      findWords(request, words, category)
    ),

    ...findWords(request, deliverables, "deliverable"),

    ...findWords(request, vagueTerms, "description", "vague"),

    ...deadlines.exact.flatMap((pattern) =>
      findPattern(request, pattern, "deadline")
    ),

    ...deadlines.vague.flatMap((pattern) =>
      findPattern(request, pattern, "deadline", "vague")
    ),

    ...constraints.flatMap((pattern) =>
      findPattern(request, pattern, "constraint")
    )
  ]);

  // Responsibilities are preserved separately.
  const owners = responsibilities
    .flatMap((pattern) =>
      findPattern(request, pattern, "responsibility")
    )
    .map((owner) => {
      const cut = items.find(
        (item) =>
          item.startIndex < owner.endIndex &&
          item.endIndex > owner.endIndex
      );

      if (!cut) {
        return owner;
      }

      return {
        ...owner,
        endIndex: cut.endIndex,
        phrase: request.slice(owner.startIndex, cut.endIndex)
      };
    });

  return [...items, ...owners]
    .sort((a, b) => a.startIndex - b.startIndex)
    .map((item, index): CoreExtractedPhrase => ({
      ...item,
      id: `phrase-${index + 1}`,
      signal: signalFor(request, item)
    }));
}
