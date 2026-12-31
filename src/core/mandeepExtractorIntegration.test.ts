import { describe, expect, it } from "vitest";

import { generateBrief } from "./reviewEngine";

import {
  extractPhrases
} from "../analyzer/phraseExtractor";

describe("Mandeep Extractor Integration", () => {

  const request =
    "Create a one-page website. Show the training schedule.";

  it("returns phrases with valid IDs and source positions", () => {

    const phrases = extractPhrases(request);

    expect(phrases.length).toBeGreaterThan(0);

    phrases.forEach((phrase) => {

      expect(phrase.id).toBeTruthy();

      expect(
        request.slice(
          phrase.startIndex,
          phrase.endIndex
        )
      ).toBe(phrase.phrase);

    });

  });

  it("works with the core review engine through dependency injection", () => {

    const result = generateBrief(
      request,
      {
        extractor: extractPhrases
      }
    );

    expect(result.extractedPhrases)
      .toEqual(extractPhrases(request));

  });

});
