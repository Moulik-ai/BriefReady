import { describe, expect, it } from "vitest";

import { generateBrief } from "../core/reviewEngine";
import { extractPhrases } from "./phraseExtractor";

describe("Mandeep phrase extractor integration", () => {
  const request =
    "Create a one-page website. Show the training schedule.";

  it("returns core-compatible phrases with IDs and accurate source spans", () => {
    const phrases = extractPhrases(request);

    expect(phrases.length).toBeGreaterThan(0);

    for (const phrase of phrases) {
      expect(phrase.id).toBeTruthy();
      expect(request.slice(phrase.startIndex, phrase.endIndex)).toBe(
        phrase.phrase
      );
    }
  });

  it("can be supplied to the review engine through dependency injection", () => {
    const result = generateBrief(request, {
      extractor: extractPhrases
    });

    expect(result.extractedPhrases).toEqual(extractPhrases(request));
  });
});
