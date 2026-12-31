import { describe, expect, it } from "vitest";
import { generateBrief } from "./reviewEngine";
import type { PhraseExtractor } from "../types";

describe("Review Engine Extensibility", () => {

  it("uses a custom extractor when provided", () => {

    const customExtractor: PhraseExtractor = () => [
      {
        id: "custom-1",
        phrase: "Build an online store",
        category: "website",
        startIndex: 0,
        endIndex: 22,
        signal: "positive"
      }
    ];

    const result = generateBrief(
      "Build an online store",
      {
        extractor: customExtractor
      }
    );

    expect(result.extractedPhrases).toHaveLength(1);

    expect(result.requirements).toHaveLength(1);

    expect(result.requirements[0].status)
      .toBe("confirmed");
  });

});
describe("generateBrief", () => {
  it("extracts and classifies recognised phrases", () => {
    const request =
      "Build a website for my academy. We might add payments later.";

    const result = generateBrief(request);

    expect(result.originalRequest).toBe(request);

    expect(result.extractedPhrases).toHaveLength(2);

    expect(
  result.requirements.filter(
    requirement => requirement.status !== "missing"
  )
).toHaveLength(2);

    expect(result.requirements[0].status).toBe("confirmed");

    expect(result.requirements[1].status).toBe("unclear");
  });

  it("returns empty results when no phrases are recognised", () => {
    const result = generateBrief("Hello, how are you?");

    expect(result.extractedPhrases).toHaveLength(0);
    expect(result.requirements).toHaveLength(0);
  });

  it("includes missing information in the final brief", () => {
    const result = generateBrief(
      "Build a website that displays the training schedule."
    );

    expect(
      result.requirements.some((item) => item.status === "missing")
    ).toBe(true);
  });

  it("preserves classified and missing requirements together", () => {
    const result = generateBrief(
      "Build a website and display the training schedule."
    );

    expect(
      result.requirements.some((item) => item.effect === "include")
    ).toBe(true);

    expect(
      result.requirements.some((item) => item.effect === "clarify")
    ).toBe(true);

    expect(
      result.requirements.some((item) => item.status === "missing")
    ).toBe(true);
  });

  it("allows a custom question generator", () => {

  const result = generateBrief(
    "Build a portfolio website.",
    {
      questionGenerator: () => [
        {
          id: "custom-question",
          text: "What is the expected delivery date?",
          priorityScore: 95,
          priorityReason: "Custom priority.",
          relatedRequirementIds: []
        }
      ]
    }
  );

  expect(result.questions).toHaveLength(1);

  expect(result.questions[0].id)
    .toBe("custom-question");

  expect(result.questions[0].priorityScore)
    .toBe(95);
});

});