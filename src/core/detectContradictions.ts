import type { Requirement } from "../types";

function normalizeRequirementSubject(
  phrase: string
): string {

  let normalized = phrase
    .toLowerCase()
    .replace(/[.,!?;:()[\]{}"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const prefixes = [
    /^(?:we|i)\s+(?:do not|don't)\s+include\s+/,
    /^(?:we|i)\s+(?:do not|don't)\s+want\s+/,
    /^(?:we|i)\s+(?:do not|don't)\s+need\s+/,
    /^(?:we|i)\s+(?:might|may|want|need|would like to)\s+/,
    /^(?:please\s+)?(?:do not|don't|must not|mustn't|should not|shouldn't)\s+/,
    /^(?:without|no)\s+/,
    /^(?:include|add|enable|allow|support|provide|use|implement|integrate|accept)\s+/
  ];

  let previous: string;

  do {
    previous = normalized;

    for (const prefix of prefixes) {
      normalized = normalized.replace(prefix, "");
    }

  } while (normalized !== previous);

  return normalized.trim();
}


function dateValue(phrase: string): string | null {
  const match = phrase.match(/\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b/i);
  return match ? match[0].toLowerCase().replace(/\s+/g, " ").trim() : null;
}

export function detectContradictions(
  requirements: Requirement[]
): Requirement[] {

  const result = requirements.map(requirement => ({
    ...requirement,
    sourcePhraseIds: [...requirement.sourcePhraseIds],
    sourceSpans: [...requirement.sourceSpans]
  }));

  const groups = new Map<string, number[]>();

  result.forEach((requirement, index) => {

    if (requirement.status !== "confirmed") {
      return;
    }

    if (
      requirement.effect !== "include" &&
      requirement.effect !== "exclude"
    ) {
      return;
    }

    const subject = normalizeRequirementSubject(
      requirement.title
    );

    if (!subject) {
      return;
    }

    const existing = groups.get(subject) ?? [];

    existing.push(index);

    groups.set(subject, existing);
  });

  // Distinct explicit launch/delivery dates conflict even when the surrounding
  // wording differs (for example, "launch on 5 May" vs "go live on 12 May").
  const dated = result
    .map((requirement, index) => ({ requirement, index, value: dateValue(requirement.title) }))
    .filter((entry) => entry.value !== null && /\b(launch|go live|deliver|deadline|due|release)\b/i.test(entry.requirement.title));
  const dateValues = new Set(dated.map((entry) => entry.value));

  if (dateValues.size > 1) {
    const indices = dated.map((entry) => entry.index);
    for (const index of indices) {
      const requirement = result[index];
      requirement.status = "unclear";
      requirement.effect = "clarify";
      requirement.conflictWithRequirementIds = indices
        .filter((otherIndex) => otherIndex !== index)
        .map((otherIndex) => result[otherIndex].id);
      requirement.reason = "The client provided conflicting project dates.";
    }
  }

  for (const indices of groups.values()) {

    const hasInclusion = indices.some(
      index => result[index].effect === "include"
    );

    const hasExclusion = indices.some(
      index => result[index].effect === "exclude"
    );

    if (!hasInclusion || !hasExclusion) {
      continue;
    }

    for (const index of indices) {

      const requirement = result[index];

      requirement.status = "unclear";
      requirement.effect = "clarify";

      requirement.conflictWithRequirementIds =
        indices
          .filter(otherIndex => otherIndex !== index)
          .map(otherIndex => result[otherIndex].id);

      requirement.reason =
        "The client provided conflicting instructions about this requirement.";
    }
  }

  return result;
}