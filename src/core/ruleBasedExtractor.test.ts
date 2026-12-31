import { describe, it, expect } from "vitest";
import { ruleBasedExtractPhrases } from "./ruleBasedExtractor";

describe("General Purpose Extractor", () => {

  it("extracts website requirements", () => {

    const result = ruleBasedExtractPhrases(
      "Build a website for my business."
    );

    expect(result).toHaveLength(1);
    expect(result[0].signal).toBe("positive");
  });

  it("extracts e-commerce requirements", () => {

    const result = ruleBasedExtractPhrases(
      "Create an online store and include product search and checkout."
    );

    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("extracts educational requirements", () => {

    const result = ruleBasedExtractPhrases(
      "Students should submit assignments online."
    );

    expect(result.length).toBeGreaterThan(0);
    expect(result[0].signal).toBe("positive");
  });

  it("extracts healthcare requirements", () => {

    const result = ruleBasedExtractPhrases(
      "Create a patient portal. Allow patients to book appointments."
    );

    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("identifies excluded requirements", () => {

    const result = ruleBasedExtractPhrases(
      "Do not include social login."
    );

    expect(result[0].signal).toBe("negative");
  });

  it("identifies tentative requirements", () => {

    const result = ruleBasedExtractPhrases(
      "We might add payment support later."
    );

    expect(result[0].signal).toBe("tentative");
  });

  it("identifies ambiguous booking requirements", () => {

    const result = ruleBasedExtractPhrases(
      "We need users to book appointments."
    );

    expect(result[0].signal).toBe("ambiguous");
  });

  it("ignores unrelated descriptive information", () => {

    const result = ruleBasedExtractPhrases(
      "Our company was founded in 2015 and has 25 employees."
    );

    expect(result).toHaveLength(0);
  });

  it("preserves original source positions", () => {

    const request =
      "Please create a portfolio website.";

    const result = ruleBasedExtractPhrases(request);

    for (const phrase of result) {

      expect(
        request.slice(
          phrase.startIndex,
          phrase.endIndex
        )
      ).toBe(phrase.phrase);
    }
  });

  it("preserves repeated phrases from different source locations", () => {

  const request =
    "Create a website. Create a website.";

  const result =
    ruleBasedExtractPhrases(request);

  expect(result).toHaveLength(2);

  expect(result[0].startIndex)
    .not.toBe(result[1].startIndex);
});

it("separates ambiguous and negative requirements", () => {

  const result = ruleBasedExtractPhrases(
    "We need appointment booking, but no online payments."
  );

  expect(result).toHaveLength(2);

  expect(result[0].signal).toBe("ambiguous");
  expect(result[1].signal).toBe("negative");
});
it("handles exclusions without classifying the whole request as negative", () => {

  const result = ruleBasedExtractPhrases(
    "Build a website without online payments."
  );

  expect(result).toHaveLength(2);

  expect(result[0].signal).toBe("positive");
  expect(result[1].signal).toBe("negative");
});

it("recognises tentative requirements", () => {

  const result = ruleBasedExtractPhrases(
    "We might add payment support later."
  );

  expect(result).toHaveLength(1);
  expect(result[0].signal).toBe("tentative");
});
});