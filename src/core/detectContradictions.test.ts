import { describe, it, expect } from "vitest";
import { detectContradictions } from "./detectContradictions";
import type { Requirement } from "../types";

describe("Contradiction Detection", () => {

  const createRequirement = (
    id: string,
    title: string,
    effect: "include" | "exclude"
  ): Requirement => ({
    id,
    title,
    description: title,
    status: "confirmed",
    effect,
    sourcePhraseIds: [id],
    sourceSpans: [],
    reason: "Test requirement"
  });

  it("detects direct contradictory requirements", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "Include online payments",
        "include"
      ),
      createRequirement(
        "req-2",
        "Do not include online payments",
        "exclude"
      )
    ];

    const result = detectContradictions(requirements);

    expect(result).toHaveLength(2);

    expect(result[0].status).toBe("unclear");
    expect(result[1].status).toBe("unclear");

    expect(result[0].effect).toBe("clarify");
    expect(result[1].effect).toBe("clarify");
  });

  it("preserves non-conflicting requirements", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "Include online payments",
        "include"
      ),
      createRequirement(
        "req-2",
        "Include user authentication",
        "include"
      )
    ];

    const result = detectContradictions(requirements);

    expect(result[0].status).toBe("confirmed");
    expect(result[1].status).toBe("confirmed");
  });

  it("does not modify the original requirements", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "Include online payments",
        "include"
      ),
      createRequirement(
        "req-2",
        "Do not include online payments",
        "exclude"
      )
    ];

    detectContradictions(requirements);

    expect(requirements[0].status).toBe("confirmed");
    expect(requirements[1].status).toBe("confirmed");
  });

});