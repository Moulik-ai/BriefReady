import type { Question, Requirement } from "../types";

type QuestionIntent =
  | "deadline"
  | "date_conflict"
  | "scope"
  | "security"
  | "payment"
  | "pc_configuration"
  | "inventory"
  | "product_catalogue"
  | "shipping"
  | "booking"
  | "budget"
  | "schedule"
  | "design"
  | "general";

interface QuestionGroup {
  intent: QuestionIntent;
  requirements: Requirement[];
}

const INTENT_PATTERNS: Record<
  QuestionIntent,
  RegExp
> = {
  deadline:
    /\b(deadline|delivery date|launch date|go live|timeline)\b/i,

  date_conflict:
    /$^/,

  scope:
    /\b(website purpose|project purpose|primary goal|main visitor action|business model)\b/i,

  security:
    /\b(authentication|login|sign in|access control|permissions|security|user roles)\b/i,

  payment:
    /\b(payment|payments|checkout|transaction|billing|subscription)\b/i,

  pc_configuration:
    /\b(pc configuration|pc configurator|component compatibility|compatible components|custom pc build)\b/i,

  inventory:
    /\b(inventory|stock|product catalogue management|catalogue updates|product availability)\b/i,

  product_catalogue:
    /\b(product catalogue information|pc catalogue information|product specifications|product details|catalogue source|product images)\b/i,

  shipping:
    /\b(delivery and collection|shipping|delivery options|courier|pickup)\b/i,

  booking:
    /\b(book|booking|appointment|reservation|reserve|trial)\b/i,

  budget:
    /\b(budget|project cost|allocated amount|spending limit)\b/i,

  schedule:
    /\b(schedule|timetable|opening hours|availability calendar)\b/i,

  design:
    /\b(design|layout|appearance|colour scheme|color scheme|branding|visual style)\b/i,

  general:
    /$^/
};

const INTENT_PRIORITY: Record<
  QuestionIntent,
  number
> = {
  deadline: 100,
  date_conflict: 100,
  scope: 98,
  security: 92,
  payment: 91,
  pc_configuration: 89,
  booking: 87,
  product_catalogue: 84,
  inventory: 82,
  shipping: 78,
  budget: 76,
  schedule: 72,
  design: 45,
  general: 0
};

function identifyIntent(
  requirement: Requirement
): QuestionIntent {

  const text = [
    requirement.title,
    requirement.description
  ].join(" ");

  const priorityOrder: QuestionIntent[] = [
    "deadline",
    "scope",
    "security",
    "shipping",
    "payment",
    "pc_configuration",
    "booking",
    "inventory",
    "product_catalogue",
    "budget",
    "schedule",
    "design"
  ];

  if (
    requirement.conflictWithRequirementIds?.length &&
    /conflicting project dates/i.test(requirement.reason)
  ) {
    return "date_conflict";
  }

  for (const intent of priorityOrder) {

    if (INTENT_PATTERNS[intent].test(text)) {
      return intent;
    }
  }

  return "general";
}

function createQuestionText(
  intent: QuestionIntent,
  requirements: Requirement[]
): string {

  switch (intent) {

    case "deadline":
      return "What is the exact expected delivery or launch date?";

    case "date_conflict":
      return `You mentioned conflicting project dates: ${requirements.map((requirement) => requirement.title).join("; ")}. Which date should we use?`;

    case "scope":
      return "What is the main outcome you want from this website: product browsing, comparison, custom configuration, quote requests, or direct purchases?";

    case "security":
      return "Who needs access to the system, and what permissions or authentication methods should each user have?";

    case "payment":
      return "Which payment methods and checkout behaviour should customers be able to use?";

    case "pc_configuration":
      return "Which components can customers configure, and what compatibility rules should prevent invalid PC builds?";

    case "inventory":
      return "Who will manage product listings, prices, and stock availability after launch?";

    case "product_catalogue":
      return "Who will provide the product names, specifications, prices, and images for the catalogue?";

    case "shipping":
      return "Which locations will you deliver to, and how should shipping charges or collection options be handled?";

    case "booking":
      return "How should the booking process work: instant reservations, selecting available time slots, or submitting a request for confirmation?";

    case "budget":
      return "What budget range or spending limit should we plan around?";

    case "schedule":
      return "Who will provide and maintain the schedule, and how frequently will it need updating?";

    case "design":
      return "Do you have specific design preferences, branding guidelines, or reference examples?";

    case "general": {

      const titles = requirements
        .map(requirement => requirement.title);

      if (titles.length === 1) {
        return `Could you clarify the requirement: ${titles[0]}?`;
      }

      return `Could you clarify these related requirements: ${titles.join(", ")}?`;
    }
  }
}

function calculatePriority(
  intent: QuestionIntent,
  requirements: Requirement[]
): {
  score: number;
  reason: string;
} {

  const basePriority =
    intent === "general"
      ? requirements.some(
          requirement => requirement.status === "unclear"
        )
        ? 60
        : 50
      : INTENT_PRIORITY[intent];

  const coverageBonus =
    Math.min(requirements.length - 1, 4) * 5;

  const score = Math.min(
    100,
    basePriority + coverageBonus
  );

  const intentReasons: Record<
    QuestionIntent,
    string
  > = {
    deadline:
      "Delivery timing affects project planning and scheduling.",

    date_conflict:
      "The project cannot be scheduled reliably until the conflicting dates are resolved.",

    scope:
      "The primary visitor action determines the site's user journey and essential features.",

    security:
      "Access control affects how the system and its users are designed.",

    payment:
      "Payment choices affect checkout design, payment integrations, and order handling.",

    pc_configuration:
      "Compatibility rules determine whether customers can create valid PC builds.",

    inventory:
      "Product and stock ownership affects catalogue accuracy after launch.",

    product_catalogue:
      "Accurate product specifications and prices are essential to a useful PC catalogue.",

    shipping:
      "Delivery rules affect checkout, customer expectations, and fulfilment.",

    booking:
      "Booking decisions can affect user journeys and scheduling behaviour.",

    budget:
      "Budget clarification helps determine project scope and feasibility.",

    schedule:
      "Schedule ownership affects ongoing content management.",

    design:
      "Design clarification helps establish the desired visual direction.",

    general:
      requirements.some(
        requirement => requirement.status === "unclear"
      )
        ? "Clarifies an ambiguous requirement."
        : "Obtains information missing from the request."
  };

  const coverageReason =
    requirements.length > 1
      ? ` This question addresses ${requirements.length} related requirements.`
      : "";

  return {
    score,
    reason: intentReasons[intent] + coverageReason
  };
}

export function generateQuestions(
  requirements: Requirement[]
): Question[] {

  const groups = new Map<string, QuestionGroup>();

  const pendingRequirements = requirements.filter(
    requirement =>
      requirement.status === "unclear" ||
      requirement.status === "missing"
  );

  for (const requirement of pendingRequirements) {

    const intent = identifyIntent(requirement);

    const key =
      intent === "general"
        ? `general-${requirement.id}`
        : intent;

    const existingGroup = groups.get(key);

    if (existingGroup) {

      existingGroup.requirements.push(requirement);

    } else {

      groups.set(key, {
        intent,
        requirements: [requirement]
      });
    }
  }

  const generatedQuestions = Array.from(
    groups.values()
  ).map(group => {

    const priority = calculatePriority(
      group.intent,
      group.requirements
    );

    return {
      text: createQuestionText(
        group.intent,
        group.requirements
      ),

      priorityScore: priority.score,

      priorityReason: priority.reason,

      relatedRequirementIds:
        group.requirements.map(
          requirement => requirement.id
        )
    };
  });

  generatedQuestions.sort(
    (a, b) => b.priorityScore - a.priorityScore
  );

  return generatedQuestions.map(
    (question, index): Question => ({
      id: `question-${index + 1}`,
      ...question
    })
  );
}