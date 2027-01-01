import { generateBrief } from "../core";
import type { Requirement } from "../types";
import type { Category, EngineState, Item, Question } from "./types";

function categoryFor(requirement: Requirement): Category {
  const title = requirement.title.toLowerCase();

  if (/\b(website|web site|web app|webpage|page|portal|storefront|landing page|website purpose)\b/.test(title)) {
    return "page";
  }
  // Core requirements preserve the client's wording (for example,
  // "Launch on 5 May" rather than normalising it to "Launch date").
  // Categorise explicit date-bearing launch/delivery statements as dates too.
  if (
    /\b(deadline|launch date|delivery date|timeline|go live|release date|due date)\b/.test(title) ||
    /\b(?:launch|deliver(?:y)?|due|release)\s+(?:on|by|before)\b/.test(title)
  ) {
    return "date";
  }
  if (/\b(budget|project cost|spending limit|price range|maximum spend)\b/.test(title)) {
    return "limit";
  }
  if (/\b(owner|ownership|management|maintainer|responsibility|schedule ownership)\b/.test(title)) {
    return "owner";
  }
  if (/\b(content|catalogue|catalog|product details|specifications|photos|images|logo|copy|text|documentation)\b/.test(title)) {
    return "content";
  }
  return "feature";
}

function deadlineRisk(questionText: string, priorityScore: number): number {
  if (/deadline|launch|delivery date|timeline|go live/i.test(questionText)) return 3;
  if (priorityScore >= 90) return 2;
  if (priorityScore >= 75) return 1;
  return 0;
}

/**
 * Adapts the canonical core-engine output to the state contract expected by
 * Shivansh's React UI. The UI does not run a second, competing extractor.
 */
export function analyzeWithCore(rawText: string): EngineState {
  const brief = generateBrief(rawText);
  const requirementToItemId = new Map<string, string>();

  const items: Item[] = brief.requirements.map((requirement) => {
    const id = `core-${requirement.id}`;
    requirementToItemId.set(requirement.id, id);
    return {
      id,
      category: categoryFor(requirement),
      label: requirement.title,
      status: requirement.status,
      excluded: requirement.effect === "exclude",
      approved: false,
      source: requirement.sourceSpans[0]
        ? {
            start: requirement.sourceSpans[0].start,
            end: requirement.sourceSpans[0].end,
          }
        : null,
    };
  });

  const questions: Question[] = brief.questions.flatMap((question) => {
    const relatedItemIds = question.relatedRequirementIds
      .map((requirementId) => requirementToItemId.get(requirementId))
      .filter((itemId): itemId is string => Boolean(itemId));

    if (relatedItemIds.length === 0) return [];

    return [{
      id: `core-${question.id}`,
      itemId: relatedItemIds[0],
      relatedItemIds,
      text: question.text,
      tasksAffected: relatedItemIds.length,
      deadlineRisk: deadlineRisk(question.text, question.priorityScore),
      priorityScore: question.priorityScore,
      priorityReason: question.priorityReason,
    }];
  });

  // Source-backed requirements appear in the same order as the client message;
  // missing-information checks (which have no source span) follow them.
  items.sort((a, b) => {
    if (a.source && b.source) return a.source.start - b.source.start;
    if (a.source) return -1;
    if (b.source) return 1;
    return a.id.localeCompare(b.id);
  });

  return {
    rawText,
    items,
    questions,
    questionOrder: [],
  };
}
