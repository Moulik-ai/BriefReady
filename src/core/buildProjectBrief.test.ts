import { describe, it, expect } from "vitest";
import { buildProjectBrief } from "./buildProjectBrief";
import type { Requirement } from "../types";

describe("buildProjectBrief", () => {
  const requirements: Requirement[] = [
    {
      id: "1",
      title: "Build a website",
      description: "Create a website",
      status: "confirmed",
      effect: "include",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Explicitly requested"
    },
    {
      id: "2",
      title: "Online payments",
      description: "Do not include online payments",
      status: "confirmed",
      effect: "exclude",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Explicitly excluded"
    },
    {
      id: "3",
      title: "Trial booking",
      description: "Booking method is unclear",
      status: "unclear",
      effect: "clarify",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Multiple interpretations"
    },
    {
      id: "4",
      title: "Project deadline",
      description: "Deadline not provided",
      status: "missing",
      effect: "clarify",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Not provided"
    }
  ];

  it("separates confirmed inclusions", () => {
    const result = buildProjectBrief(requirements,
        "Build a website for my football academy."
    );

    expect(result.confirmedScope).toHaveLength(1);
    expect(result.confirmedScope[0].title).toBe("Build a website");
  });

  it("separates explicit exclusions", () => {
    const result = buildProjectBrief(requirements,
        "Build a website for my football academy."
    );

    expect(result.exclusions).toHaveLength(1);
    expect(result.exclusions[0].title).toBe("Online payments");
  });

  it("groups unclear and missing requirements", () => {
    const result = buildProjectBrief(requirements,
        "Build a website for my football academy."
    );

    expect(result.pendingClarifications).toHaveLength(2);
  });

  it("does not lose or duplicate requirements", () => {
    const result = buildProjectBrief(requirements,
        "Build a website for my football academy."
    );

    
    const total =
      result.confirmedScope.length +
      result.exclusions.length +
      result.pendingClarifications.length;

    expect(total).toBe(requirements.length);
  });

  it("preserves the original request as the overview", () => {
  const originalRequest =
    "Build a website for my football academy.";

  const result = buildProjectBrief(
    requirements,
    originalRequest
  );

  expect(result.overview).toBe(originalRequest);
});
it("separates confirmed scope, exclusions and pending requirements", () => {

  const requirements: Requirement[] = [

    {
      id: "req-1",
      title: "User authentication",
      description: "User authentication",
      status: "confirmed",
      effect: "include",
      sourcePhraseIds: ["p1"],
      sourceSpans: [],
      reason: "Explicitly requested."
    },

    {
      id: "req-2",
      title: "Online payments",
      description: "Online payments",
      status: "confirmed",
      effect: "exclude",
      sourcePhraseIds: ["p2"],
      sourceSpans: [],
      reason: "Explicitly excluded."
    },

    {
      id: "req-3",
      title: "Subscription support",
      description: "Subscription support",
      status: "unclear",
      effect: "clarify",
      sourcePhraseIds: ["p3"],
      sourceSpans: [],
      reason: "Tentative request."
    }
  ];

  const brief = buildProjectBrief(
    requirements,
    "Create an online store."
  );

  expect(brief.confirmedScope).toHaveLength(1);

  expect(brief.exclusions).toHaveLength(1);

  expect(brief.pendingClarifications).toHaveLength(1);

  expect(brief.conflicts).toHaveLength(0);
});

it("groups contradictory requirements in the project brief", () => {

  const requirements: Requirement[] = [

    {
      id: "req-1",
      title: "Include online payments",
      description: "Include online payments",
      status: "unclear",
      effect: "clarify",
      sourcePhraseIds: ["p1"],
      sourceSpans: [
        { start: 0, end: 24 }
      ],
      conflictWithRequirementIds: ["req-2"],
      reason: "Conflicting instruction."
    },

    {
      id: "req-2",
      title: "Exclude online payments",
      description: "Exclude online payments",
      status: "unclear",
      effect: "clarify",
      sourcePhraseIds: ["p2"],
      sourceSpans: [
        { start: 40, end: 65 }
      ],
      conflictWithRequirementIds: ["req-1"],
      reason: "Conflicting instruction."
    }
  ];

  const brief = buildProjectBrief(
    requirements,
    "Include online payments, but exclude online payments."
  );

  expect(brief.conflicts).toHaveLength(1);

  expect(brief.conflicts[0].requirementIds).toEqual([
    "req-1",
    "req-2"
  ]);

  expect(brief.pendingClarifications).toHaveLength(2);

  expect(brief.confirmedScope).toHaveLength(0);
});

it("places every requirement into exactly one brief section", () => {

  const requirements: Requirement[] = [

    {
      id: "req-1",
      title: "Portfolio website",
      description: "Portfolio website",
      status: "confirmed",
      effect: "include",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Confirmed."
    },

    {
      id: "req-2",
      title: "Social login",
      description: "Social login",
      status: "confirmed",
      effect: "exclude",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Excluded."
    },

    {
      id: "req-3",
      title: "Booking process",
      description: "Booking process",
      status: "unclear",
      effect: "clarify",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Ambiguous."
    },

    {
      id: "req-4",
      title: "Project deadline",
      description: "Project deadline",
      status: "missing",
      effect: "clarify",
      sourcePhraseIds: [],
      sourceSpans: [],
      reason: "Missing."
    }
  ];

  const brief = buildProjectBrief(requirements, "");

  const allBriefRequirements = [
    ...brief.confirmedScope,
    ...brief.exclusions,
    ...brief.pendingClarifications
  ];

  expect(allBriefRequirements).toHaveLength(4);

  expect(
    new Set(allBriefRequirements.map(item => item.id)).size
  ).toBe(4);
});
});