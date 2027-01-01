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

  // 4. Gaming-PC website discovery. These checks are deliberately conditional:
  // a PC catalogue has different unanswered decisions from a brochure website.
  const gamingPcPattern =
    /\b(?:gaming\s*(?:pcs?|computers?|rigs?)|pc\s+builder|custom\s+gaming\s+pc)\b/i;
  const gamingPcMatch = findSourceSpan(request, gamingPcPattern);
  const isGamingPcProject =
    gamingPcMatch.length > 0 &&
    /\b(website|web\s*site|web\s*app|online\s*store|storefront|platform|site)\b/i.test(request);

  if (isGamingPcProject) {
    const hasDefinedPurpose =
      /\b(sell|selling|buy|purchase|showcase|display|compare|catalog(?:ue)?|browse|configure|customi[sz]e|custom build|request a quote|quote|enquir(?:y|ies)|contact sales|product listings?)\b/i.test(request);

    if (!hasDefinedPurpose) {
      missingRequirements.push(
        createMissingRequirement(
          "missing-website-purpose",
          "Website purpose",
          "Should visitors browse prebuilt PCs, compare systems, configure a custom PC, request a quote, or purchase directly?",
          "The request identifies the product category but not the main visitor action.",
          gamingPcMatch
        )
      );
    }

    const productInfoOwnerPattern =
      /\b(?:i|we|the client|our team|the team|staff|admin|manager)\b.{0,45}\b(?:provide|send|supply|share|upload|maintain|manage|update)\b.{0,55}\b(?:product names?|product details?|pc details?|computer details?|component details?|catalog(?:ue)?|specification|specs|prices?)\b/i;
    if (!productInfoOwnerPattern.test(request)) {
      missingRequirements.push(
        createMissingRequirement(
          "missing-pc-catalogue-source",
          "PC catalogue information",
          "Who will provide the PC or component names, specifications, prices, and product images?",
          "A gaming-PC catalogue needs accurate product information, but its source is not specified.",
          gamingPcMatch
        )
      );
    }

    const catalogueManagementPattern =
      /\b(?:i|we|the client|our team|the team|staff|admin|manager|store owner)\b.{0,50}\b(?:manage|maintain|update|edit|control|handle)\b.{0,60}\b(?:catalog(?:ue)?|products?|listings?|prices?|stock|inventory|availability)\b|\b(?:stock|inventory|product listings?|catalog(?:ue)?)\b.{0,45}\b(?:managed|maintained|updated|controlled)\s+by\b/i;
    if (!catalogueManagementPattern.test(request)) {
      missingRequirements.push(
        createMissingRequirement(
          "missing-pc-catalogue-management",
          "Product catalogue management",
          "Who will add and update PC listings, prices, and stock availability after launch?",
          "The ongoing owner of product and stock updates is not specified.",
          gamingPcMatch
        )
      );
    }

    const isConfigurator =
      /\b(pc\s*builder|configur(?:e|ator|ation)|customi[sz]e|custom build|choose components|component compatibility)\b/i.test(request);
    if (isConfigurator && !/\b(compatib(?:le|ility)|supported components?|component rules|configuration rules)\b/i.test(request)) {
      missingRequirements.push(
        createMissingRequirement(
          "missing-pc-configuration-rules",
          "PC configuration rules",
          "Which components can customers choose, and what compatibility rules should prevent invalid builds?",
          "A custom PC configurator needs rules for compatible components and valid builds.",
          gamingPcMatch
        )
      );
    }

    const onlinePurchaseIntent =
      /\b(sell|selling|buy|purchase|cart|checkout|e-?commerce|online store|shop|order online)\b/i.test(request);
    const paymentMentioned =
      /\b(payment|payments|checkout|cash on delivery|upi|credit card|debit card|bank transfer|payment gateway)\b/i.test(request);
    if (onlinePurchaseIntent && !paymentMentioned) {
      missingRequirements.push(
        createMissingRequirement(
          "missing-pc-payment-methods",
          "Payment methods",
          "Which payment methods should customers be able to use at checkout?",
          "The request implies online purchases but does not specify accepted payment methods.",
          gamingPcMatch
        )
      );
    }

    const deliveryMentioned =
      /\b(deliver(?:y|ies)?|ship(?:ping)?|courier|pickup|pick-up|collect(?:ion)?)\b/i.test(request);
    if (onlinePurchaseIntent && !deliveryMentioned) {
      missingRequirements.push(
        createMissingRequirement(
          "missing-pc-delivery-policy",
          "Delivery and collection",
          "Where should PCs be delivered, and should delivery charges be calculated at checkout or confirmed separately?",
          "Online orders need a delivery or collection arrangement before the checkout flow can be finalised.",
          gamingPcMatch
        )
      );
    }
  }

  return missingRequirements;
}