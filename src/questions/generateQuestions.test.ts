import { describe, it, expect } from "vitest";

import { generateQuestions } from "./generateQuestions";

import type { Requirement } from "../types";

function createRequirement(
  id: string,
  title: string,
  status: "confirmed" | "unclear" | "missing",
  description = title
): Requirement {

  return {
    id,
    title,
    description,
    status,
    effect:
      status === "confirmed"
        ? "include"
        : "clarify",
    sourcePhraseIds: [id],
    sourceSpans: [],
    reason: "Test requirement"
  };
}

describe("Question Generation", () => {

  it("generates questions only for pending requirements", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "User authentication",
        "confirmed"
      ),

      createRequirement(
        "req-2",
        "Booking process",
        "unclear"
      ),

      createRequirement(
        "req-3",
        "Project deadline",
        "missing"
      )
    ];

    const result = generateQuestions(requirements);

    expect(result).toHaveLength(2);
  });

  it("groups related booking requirements", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "Appointment booking",
        "unclear"
      ),

      createRequirement(
        "req-2",
        "Reservation process",
        "missing"
      )
    ];

    const result = generateQuestions(requirements);

    expect(result).toHaveLength(1);

    expect(result[0].relatedRequirementIds).toEqual([
      "req-1",
      "req-2"
    ]);
  });

  it("prioritises deadlines over design questions", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "Design preferences",
        "unclear"
      ),

      createRequirement(
        "req-2",
        "Project deadline",
        "missing"
      )
    ];

    const result = generateQuestions(requirements);

    expect(result[0].relatedRequirementIds)
      .toContain("req-2");

    expect(result[0].priorityScore)
      .toBeGreaterThan(result[1].priorityScore);
  });

  it("generates payment-specific questions", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "Payment integration",
        "unclear"
      )
    ];

    const result = generateQuestions(requirements);

    expect(result[0].text.toLowerCase())
      .toContain("payment");
  });

  it("preserves links to every grouped requirement", () => {

    const requirements = [
      createRequirement(
        "req-1",
        "User authentication",
        "unclear"
      ),

      createRequirement(
        "req-2",
        "Login permissions",
        "missing"
      )
    ];

    const result = generateQuestions(requirements);

    expect(result).toHaveLength(1);

    expect(result[0].relatedRequirementIds)
      .toHaveLength(2);
  });

  it("does not generate questions for an empty requirement list", () => {

    const result = generateQuestions([]);

    expect(result).toHaveLength(0);
  });

});