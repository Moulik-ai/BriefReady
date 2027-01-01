import { describe, expect, it } from "vitest";
import {
  analyzeRequest,
  applyProposedChange,
  deriveBrief,
  proposeReplyChange,
  updateItem,
} from "./analyzer";

describe("Core engine integration", () => {
  it("uses the shared core engine for a gaming-PC website request", () => {
    const state = analyzeRequest("I need a gaming PC website.");

    expect(state.items.some((item) => /gaming PC website/i.test(item.label))).toBe(true);
    expect(state.questions.length).toBeGreaterThanOrEqual(3);
    expect(state.questions.map((question) => question.text).join(" ")).toMatch(/main outcome|product names|stock availability/i);
    expect(deriveBrief(state)).toBeDefined();
  });

  it("categorises both differently worded conflicting launch dates as dates", () => {
    const state = analyzeRequest("Launch on 5 May. Go live on 12 May.");
    const dates = state.items.filter((item) => item.category === "date");

    expect(dates).toHaveLength(2);
    expect(dates.every((item) => item.status === "unclear" && !item.approved)).toBe(true);
    expect(state.questions).toHaveLength(1);
    expect(state.questions[0].text).toContain("5 May");
    expect(state.questions[0].text).toContain("12 May");
  });

  it("links grouped questions to every related requirement and approves them together", () => {
    const state = analyzeRequest("Maybe add card payments. Maybe add UPI payments.");
    const paymentQuestion = state.questions.find((question) => /payment methods/i.test(question.text));

    expect(paymentQuestion).toBeDefined();
    expect(paymentQuestion!.relatedItemIds).toHaveLength(2);

    const proposal = proposeReplyChange(state, {
      questionId: paymentQuestion!.id,
      text: "Use one checkout with both card and UPI options.",
    });
    expect(proposal).not.toBeNull();

    const approved = applyProposedChange(state, proposal!);
    const relatedIds = paymentQuestion!.relatedItemIds!;
    for (const id of relatedIds) {
      const item = approved.items.find((candidate) => candidate.id === id);
      expect(item?.status).toBe("confirmed");
      expect(item?.approved).toBe(true);
    }
    expect(approved.questions.some((question) => question.id === paymentQuestion!.id)).toBe(false);
  });

  it("keeps a grouped question open when only one related item is manually resolved", () => {
    const state = analyzeRequest("Maybe add card payments. Maybe add UPI payments.");
    const question = state.questions[0];
    expect(question.relatedItemIds).toHaveLength(2);

    const partiallyReviewed = updateItem(state, question.relatedItemIds![0], {
      status: "confirmed",
    });

    expect(partiallyReviewed.questions).toHaveLength(1);
    expect(partiallyReviewed.questions[0].relatedItemIds).toHaveLength(1);
    expect(partiallyReviewed.questions[0].itemId).toBe(question.relatedItemIds![1]);
  });
 });
