import { describe, expect, it } from "vitest";
import { classifyRequirements } from "./classifyRequirements";
import type { ExtractedPhrase } from "../types";

describe("classifyRequirements", () => {
  it("classifies positive phrases as confirmed inclusions", () => {
    const phrases: ExtractedPhrase[] = [
      {
        id: "1",
        phrase: "Build a website",
        category: "website",
        startIndex: 0,
        endIndex: 17,
        signal: "positive"
      }
    ];

    const result = classifyRequirements(phrases);

    expect(result[0].status).toBe("confirmed");
    expect(result[0].effect).toBe("include");
  });

  it("classifies negative phrases as confirmed exclusions", () => {
    const phrases: ExtractedPhrase[] = [
      {
        id: "2",
        phrase: "No login system",
        category: "authentication",
        startIndex: 0,
        endIndex: 15,
        signal: "negative"
      }
    ];

    const result = classifyRequirements(phrases);

    expect(result[0].status).toBe("confirmed");
    expect(result[0].effect).toBe("exclude");
  });

  it("classifies ambiguous phrases as unclear", () => {
    const phrases: ExtractedPhrase[] = [
      {
        id: "3",
        phrase: "Book a trial",
        category: "booking",
        startIndex: 0,
        endIndex: 12,
        signal: "ambiguous"
      }
    ];

    const result = classifyRequirements(phrases);

    expect(result[0].status).toBe("unclear");
    expect(result[0].effect).toBe("clarify");
  });

  it("returns an empty array for empty input", () => {
    expect(classifyRequirements([])).toEqual([]);
  });

  it("merges duplicate requirements and preserves their evidence", () => {

  const phrases = [
    {
      id: "p1",
      phrase: "Add user authentication.",
      category: "general",
      startIndex: 0,
      endIndex: 24,
      signal: "positive" as const
    },
    {
      id: "p2",
      phrase: "Add user authentication!",
      category: "general",
      startIndex: 40,
      endIndex: 64,
      signal: "positive" as const
    }
  ];

  const result = classifyRequirements(phrases);

  expect(result).toHaveLength(1);

  expect(result[0].sourcePhraseIds).toEqual([
    "p1",
    "p2"
  ]);

  expect(result[0].sourceSpans).toHaveLength(2);
});


it("does not merge requirements with different classifications", () => {

  const phrases = [
    {
      id: "p1",
      phrase: "Online payments",
      category: "general",
      startIndex: 0,
      endIndex: 15,
      signal: "positive" as const
    },
    {
      id: "p2",
      phrase: "Online payments",
      category: "general",
      startIndex: 30,
      endIndex: 45,
      signal: "negative" as const
    }
  ];

  const result = classifyRequirements(phrases);

  expect(result).toHaveLength(2);

  expect(result[0].effect).toBe("include");

  expect(result[1].effect).toBe("exclude");
});
});