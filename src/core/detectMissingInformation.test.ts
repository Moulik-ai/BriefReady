import { describe, it, expect } from "vitest";
import { detectMissingInformation } from "./detectMissingInformation";

describe("detectMissingInformation", () => {
  it("detects missing schedule ownership", () => {
    const result = detectMissingInformation(
      "Build a website that displays the training schedule."
    );

    expect(
      result.some(item => item.title === "Schedule ownership")
    ).toBe(true);
  });

  it("detects an unspecified deadline when urgency is expressed", () => {
    const result = detectMissingInformation(
      "We need the website launched ASAP."
    );

    expect(
      result.some(item => item.title === "Project deadline")
    ).toBe(true);
  });

  it("detects a missing budget amount when budget is mentioned", () => {
    const result = detectMissingInformation(
      "We have a budget for this project."
    );

    expect(
      result.some(item => item.title === "Project budget")
    ).toBe(true);
  });

  it("does not flag irrelevant missing information", () => {
    const result = detectMissingInformation(
      "Build a simple portfolio website with an about section."
    );

    expect(result).toHaveLength(0);
  });

  it("does not flag information that has already been provided", () => {
    const result = detectMissingInformation(
      "Display the training schedule. I will provide and maintain it."
    );

    expect(
      result.some(item => item.title === "Schedule ownership")
    ).toBe(false);
  });

  it("does not flag a specified deadline", () => {
    const result = detectMissingInformation(
      "We need the website launched by 15 May."
    );

    expect(
      result.some(item => item.title === "Project deadline")
    ).toBe(false);
  });
  it("does not mistake unrelated asset ownership for schedule ownership", () => {

  const result = detectMissingInformation(
    "I'll provide the photographs. Show the training schedule."
  );

  expect(result.some(
    requirement => requirement.id === "missing-schedule-owner"
  )).toBe(true);
});


it("does not flag a deadline when a relative delivery period is specified", () => {

  const result = detectMissingInformation(
    "We need this ASAP. Deliver the website within 2 weeks."
  );

  expect(result.some(
    requirement => requirement.id === "missing-project-deadline"
  )).toBe(false);
});


it("recognises a budget amount with a currency suffix", () => {

  const result = detectMissingInformation(
    "Our project budget is ₹50,000."
  );

  expect(result.some(
    requirement => requirement.id === "missing-budget-amount"
  )).toBe(false);
});


it("does not ask for a numeric amount when the budget is flexible", () => {

  const result = detectMissingInformation(
    "We have a flexible budget for this project."
  );

  expect(result.some(
    requirement => requirement.id === "missing-budget-amount"
  )).toBe(false);
});


it("preserves the source location of missing information triggers", () => {

  const request =
    "We need this ASAP without a confirmed launch date.";

  const result = detectMissingInformation(request);

  const deadlineRequirement = result.find(
    requirement => requirement.id === "missing-project-deadline"
  );

  expect(deadlineRequirement).toBeDefined();

  expect(deadlineRequirement!.sourceSpans[0]).toEqual({
    start: 13,
    end: 17
  });
});

it("recognises schedule ownership assigned to a team", () => {

  const result = detectMissingInformation(
    "Show the training schedule. Our team will maintain the schedule."
  );

  expect(result.some(
    requirement => requirement.id === "missing-schedule-owner"
  )).toBe(false);
});


it("recognises flexible budgets regardless of word order", () => {

  const result = detectMissingInformation(
    "We have a flexible budget for this project."
  );

  expect(result.some(
    requirement => requirement.id === "missing-budget-amount"
  )).toBe(false);
});

});

describe("Gaming PC website information gaps", () => {
  it("asks the high-impact questions when a PC website request has no project details", () => {
    const result = detectMissingInformation("I need a gaming PC website.");
    const ids = result.map((requirement) => requirement.id);

    expect(ids).toContain("missing-website-purpose");
    expect(ids).toContain("missing-pc-catalogue-source");
    expect(ids).toContain("missing-pc-catalogue-management");
  });

  it("asks about payment and delivery only when online selling is implied", () => {
    const result = detectMissingInformation("Create an online store to sell gaming PCs.");
    const ids = result.map((requirement) => requirement.id);

    expect(ids).toContain("missing-pc-payment-methods");
    expect(ids).toContain("missing-pc-delivery-policy");
  });

  it("does not ask for payment or delivery details for a showcase-only site", () => {
    const result = detectMissingInformation("Create a showcase website to display gaming PC builds.");
    const ids = result.map((requirement) => requirement.id);

    expect(ids).not.toContain("missing-pc-payment-methods");
    expect(ids).not.toContain("missing-pc-delivery-policy");
  });
});
