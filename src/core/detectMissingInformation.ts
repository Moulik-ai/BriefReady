import type { Requirement, SourceSpan } from "../types";

function findSourceSpan(
  request: string,
  pattern: RegExp
): SourceSpan[] {

  const match = pattern.exec(request);

  if (!match) {
    return [];
  }

  return [{
    start: match.index,
    end: match.index + match[0].length
  }];
}

const SCHEDULE_PATTERN =
  /\b(?:schedule|schedules|timetable|training timings|opening hours|availability calendar)\b/i;

const SCHEDULE_OWNER_PATTERNS = [

  // Client explicitly takes responsibility.
  /\b(?:i|we)(?:'ll|’ll)?\s+(?:(?:will|shall|can|must)\s+)?(?:provide|maintain|manage|update|supply|send|upload|handle|organize|organise|take care of)\s+(?:(?:the|a|our)\s+)?(?:schedule|timetable|training timings|opening hours|availability calendar)\b/i,

  // Ownership is described after the schedule.
  /\b(?:the\s+)?(?:schedule|timetable|training timings|opening hours|availability calendar)\b.{0,60}\b(?:(?:is|are|will be)\s+)?(?:provided|maintained|managed|updated|supplied|sent|uploaded|handled)\s+by\s+(?:me|us|the client|our team|the team|staff|our staff|admin(?:istrator)?|manager|project owner|team members)\b/i,

  // A person or team is assigned responsibility.
  /\b(?:the client|our team|the team|staff|our staff|admin(?:istrator)?|manager|project owner|team members)\s+(?:will|shall|can|must|are responsible for|is responsible for)\s+(?:provide|maintain|manage|update|handle|organize|organise)\s+(?:(?:the|a|our)\s+)?(?:schedule|timetable|training timings|opening hours|availability calendar)\b/i,

  // Explicit ownership statements.
  /\b(?:i|we|the client|our team|the team|staff|manager|admin(?:istrator)?)\s+(?:will be responsible for|am responsible for|are responsible for|will handle|will manage)\s+(?:the\s+)?(?:schedule|timetable|training timings|opening hours|availability calendar)\b/i,

  // Ownership expressed through a pronoun referring to the schedule.
 /\b(?:i|we)(?:'ll|’ll)?\s+(?:(?:will|shall|can|must)\s+)?(?:provide|maintain|manage|update|supply|send|upload|handle)(?:\s+and\s+(?:provide|maintain|manage|update|supply|send|upload|handle))?\s+(?:it|them)\b/i
];

const URGENCY_PATTERN =
  /\b(?:asap|urgent|urgently|as soon as possible|soon)\b/i;

const DEADLINE_PATTERN =
  /\b(?:by|before|on|no later than|within|in)\s+(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}(?:st|nd|rd|th)?(?:\s+(?:january|february|march|april|may|june|july|august|september|october|november|december))?|\d+\s+(?:days?|weeks?|months?)|(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|the end of (?:this )?(?:week|month|year)|next\s+(?:week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i;

const OTHER_DEADLINE_PATTERN =
  /\b(?:tomorrow|next\s+(?:week|month|year)|end of (?:this )?(?:week|month|year)|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2})\b/i;

const BUDGET_PATTERN =
  /\b(?:budget|project cost|allocated amount|spending limit|price range)\b/i;

const BUDGET_AMOUNT_PATTERN =
  /\b(?:budget|project cost|allocated amount|spending limit|price range)\b\s*(?:(?:is|of|around|about|approximately|roughly|up to|between|:)\s*)?(?:₹|rs\.?|inr|\$|usd)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k|m|lakh|lakhs|crore|crores|rupees|dollars)?\b/i;

const REVERSE_BUDGET_AMOUNT_PATTERN =
  /(?:₹|rs\.?|inr|\$|usd)\s*\d[\d,]*(?:\.\d+)?\s*(?:k|m|lakh|lakhs|crore|crores|rupees|dollars)?\s*.{0,25}\bbudget\b/i;

const FLEXIBLE_BUDGET_PATTERN =
  /\b(?:budget\b.{0,35}\b(?:flexible|unlimited|not a constraint|no fixed limit)|(?:flexible|unlimited)\b.{0,35}\bbudget\b|no\s+(?:fixed|set|strict)\s+budget|budget\s+(?:is\s+)?not\s+fixed)\b/i;

function createMissingRequirement(
  id: string,
  title: string,
  description: string,
  reason: string,
  sourceSpans: SourceSpan[]
): Requirement {

  return {
    id,
    title,
    description,
    status: "missing",
    effect: "clarify",
    sourcePhraseIds: [],
    sourceSpans,
    reason
  };
}

export function detectMissingInformation(
  request: string
): Requirement[] {

  const missingRequirements: Requirement[] = [];

  // 1. Schedule ownership

  const scheduleMatch =
    findSourceSpan(request, SCHEDULE_PATTERN);

  if (scheduleMatch.length > 0) {

    const hasScheduleOwner =
      SCHEDULE_OWNER_PATTERNS.some(pattern =>
        pattern.test(request)
      );

    if (!hasScheduleOwner) {

      missingRequirements.push(
        createMissingRequirement(
          "missing-schedule-owner",
          "Schedule ownership",
          "Who will provide and maintain the schedule?",
          "A schedule is required, but its ownership is not specified.",
          scheduleMatch
        )
      );
    }
  }

  // 2. Project deadline

  const urgencyMatch =
    findSourceSpan(request, URGENCY_PATTERN);

  const hasDeadline =
    DEADLINE_PATTERN.test(request) ||
    OTHER_DEADLINE_PATTERN.test(request);

  if (urgencyMatch.length > 0 && !hasDeadline) {

    missingRequirements.push(
      createMissingRequirement(
        "missing-project-deadline",
        "Project deadline",
        "What is the exact expected project delivery date?",
        "The client expressed urgency without providing a deadline.",
        urgencyMatch
      )
    );
  }

  // 3. Project budget

  const budgetMatch =
    findSourceSpan(request, BUDGET_PATTERN);

  if (budgetMatch.length > 0) {

    const hasBudgetAmount =
      BUDGET_AMOUNT_PATTERN.test(request) ||
      REVERSE_BUDGET_AMOUNT_PATTERN.test(request);

    const hasFlexibleBudget =
      FLEXIBLE_BUDGET_PATTERN.test(request);

    if (!hasBudgetAmount && !hasFlexibleBudget) {

      missingRequirements.push(
        createMissingRequirement(
          "missing-budget-amount",
          "Project budget",
          "What budget range or spending limit should we plan around?",
          "The client mentioned the budget but did not specify an amount.",
          budgetMatch
        )
      );
    }
  }

  return missingRequirements;
}