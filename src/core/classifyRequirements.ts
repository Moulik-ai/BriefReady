import type {
  ExtractedPhrase,
  Requirement,
  RequirementStatus,
  RequirementEffect
} from "../types";

function classifySignal(signal: ExtractedPhrase["signal"]): {
  status: RequirementStatus;
  effect: RequirementEffect;
  reason: string;
} {
  switch (signal) {
    case "positive":
      return {
        status: "confirmed",
        effect: "include",
        reason: "The client explicitly requested this."
      };

    case "negative":
      return {
        status: "confirmed",
        effect: "exclude",
        reason: "The client explicitly excluded this."
      };

    case "tentative":
      return {
        status: "unclear",
        effect: "clarify",
        reason: "The client expressed uncertainty about this."
      };

    case "vague":
      return {
        status: "unclear",
        effect: "clarify",
        reason: "The requirement lacks sufficient detail."
      };

    case "ambiguous":
      return {
        status: "unclear",
        effect: "clarify",
        reason: "The phrase has multiple possible interpretations."
      };
  }
}

function normalizePhrase(phrase: string): string {
  return phrase
    .toLowerCase()
    .replace(/[.,!?;:()[\]{}"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyRequirements(
  phrases: ExtractedPhrase[]
): Requirement[] {

  const requirementMap = new Map<string, Requirement>();

  phrases.forEach((phrase, index) => {

    const classification = classifySignal(phrase.signal);

    const normalizedPhrase = normalizePhrase(phrase.phrase);

    const category = phrase.category.toLowerCase().trim();

    const key = [
      normalizedPhrase,
      category,
      classification.status,
      classification.effect
    ].join("|");

    const sourceSpan = {
      start: phrase.startIndex,
      end: phrase.endIndex
    };

    const existingRequirement = requirementMap.get(key);

    if (existingRequirement) {

      if (
        !existingRequirement.sourcePhraseIds.includes(phrase.id)
      ) {
        existingRequirement.sourcePhraseIds.push(phrase.id);
      }

      const spanAlreadyExists =
        existingRequirement.sourceSpans.some(
          span =>
            span.start === sourceSpan.start &&
            span.end === sourceSpan.end
        );

      if (!spanAlreadyExists) {
        existingRequirement.sourceSpans.push(sourceSpan);
      }

      return;
    }

    requirementMap.set(key, {
      id: `req-${phrase.id || index}`,
      title: phrase.phrase,
      description: phrase.phrase,
      status: classification.status,
      effect: classification.effect,
      sourcePhraseIds: [phrase.id],
      sourceSpans: [sourceSpan],
      reason: classification.reason
    });
  });

  return Array.from(requirementMap.values());
}