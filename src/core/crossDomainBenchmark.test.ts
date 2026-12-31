import { describe, it, expect } from "vitest";

import { generateBrief } from "./reviewEngine";

import { crossDomainCases } from "./benchmark/crossDomainCases";

describe("Cross-Domain Benchmark", () => {

  it.each(crossDomainCases)(
    "processes $domain requests correctly",
    ({ request, expectedPhrases }) => {

      const result = generateBrief(request);

      const actualPhrases =
        result.extractedPhrases.map(
          ({ phrase, signal }) => ({
            phrase,
            signal
          })
        );

      expect(actualPhrases).toEqual(expectedPhrases);

      // Verify that every extracted phrase points
      // to its exact location in the original request.

      for (const phrase of result.extractedPhrases) {

        expect(
          request.slice(
            phrase.startIndex,
            phrase.endIndex
          )
        ).toBe(phrase.phrase);
      }

      // Verify that every classified requirement
      // corresponds to an extracted phrase.

      expect(result.requirements.length)
        .toBe(expectedPhrases.length);

      // Verify that the brief has the expected
      // separation between confirmed and pending work.

      const expectedConfirmed =
        expectedPhrases.filter(
          phrase => phrase.signal === "positive"
        ).length;

      const expectedPending =
        expectedPhrases.filter(
          phrase =>
            phrase.signal === "tentative" ||
            phrase.signal === "vague" ||
            phrase.signal === "ambiguous"
        ).length;

      expect(result.projectBrief.confirmedScope)
        .toHaveLength(expectedConfirmed);

      expect(result.projectBrief.pendingClarifications)
        .toHaveLength(expectedPending);

    }
  );

  it("handles exclusions in a general project request", () => {

    const result = generateBrief(
      "Build a website without online payments."
    );

    expect(result.extractedPhrases.map(
      phrase => phrase.signal
    )).toEqual([
      "positive",
      "negative"
    ]);

    expect(result.projectBrief.confirmedScope)
      .toHaveLength(1);

    expect(result.projectBrief.exclusions)
      .toHaveLength(1);
  });

  it("handles tentative requirements", () => {

    const result = generateBrief(
      "We might add subscription support later."
    );

    expect(result.extractedPhrases).toHaveLength(1);

    expect(result.extractedPhrases[0].signal)
      .toBe("tentative");

    expect(result.projectBrief.pendingClarifications)
      .toHaveLength(1);

    expect(result.projectBrief.confirmedScope)
      .toHaveLength(0);
  });

  it("handles contradictory requirements", () => {

    const result = generateBrief(
      "Include online payments. Do not include online payments."
    );

    expect(result.projectBrief.conflicts)
      .toHaveLength(1);

    expect(result.projectBrief.confirmedScope)
      .toHaveLength(0);

    expect(result.projectBrief.pendingClarifications)
      .toHaveLength(2);
  });

  it("does not create questions for a completely confirmed request", () => {

    const result = generateBrief(
      "Create a portfolio website. Display project samples."
    );

    expect(result.questions).toHaveLength(0);
  });

  it("preserves the original request in the final brief", () => {

    const request =
      "Create a learning platform. Allow students to submit assignments.";

    const result = generateBrief(request);

    expect(result.originalRequest).toBe(request);

    expect(result.projectBrief.overview).toBe(request);
  });

});