import type {
  ProjectBrief,
  Requirement,
  RequirementConflict,
  SourceSpan
} from "../types";

function cloneRequirement(
  requirement: Requirement
): Requirement {

  return {
    ...requirement,
    sourcePhraseIds: [...requirement.sourcePhraseIds],
    sourceSpans: requirement.sourceSpans.map(span => ({
      ...span
    })),
    conflictWithRequirementIds:
      requirement.conflictWithRequirementIds
        ? [...requirement.conflictWithRequirementIds]
        : undefined
  };
}

function getConflictGroups(
  requirements: Requirement[]
): RequirementConflict[] {

  const requirementMap = new Map(
    requirements.map(requirement => [
      requirement.id,
      requirement
    ])
  );

  const conflictGroups = new Map<
    string,
    RequirementConflict
  >();

  for (const requirement of requirements) {

    const relatedIds = [
      requirement.id,
      ...(requirement.conflictWithRequirementIds ?? [])
    ]
      .filter(id => requirementMap.has(id));

    const uniqueIds = [...new Set(relatedIds)].sort();

    if (uniqueIds.length < 2) {
      continue;
    }

    const groupKey = uniqueIds.join("|");

    if (conflictGroups.has(groupKey)) {
      continue;
    }

    const conflictingRequirements = uniqueIds.map(
      id => requirementMap.get(id)!
    );

    const sourceSpans: SourceSpan[] = [];

    for (const item of conflictingRequirements) {

      for (const span of item.sourceSpans) {

        const alreadyExists = sourceSpans.some(
          existing =>
            existing.start === span.start &&
            existing.end === span.end
        );

        if (!alreadyExists) {
          sourceSpans.push({ ...span });
        }
      }
    }

    conflictGroups.set(groupKey, {
      id: `conflict-${conflictGroups.size + 1}`,
      title: "Conflicting instructions",
      description:
        "The client provided contradictory instructions. Clarification is required before either requirement can be confirmed.",
      requirementIds: uniqueIds,
      sourceSpans
    });
  }

  return Array.from(conflictGroups.values());
}

export function buildProjectBrief(
  requirements: Requirement[],
  originalRequest: string
): ProjectBrief {

  const confirmedScope = requirements
    .filter(
      requirement =>
        requirement.status === "confirmed" &&
        requirement.effect === "include"
    )
    .map(cloneRequirement);

  const exclusions = requirements
    .filter(
      requirement =>
        requirement.status === "confirmed" &&
        requirement.effect === "exclude"
    )
    .map(cloneRequirement);

  const pendingClarifications = requirements
    .filter(
      requirement =>
        !(
          requirement.status === "confirmed" &&
          (
            requirement.effect === "include" ||
            requirement.effect === "exclude"
          )
        )
    )
    .map(cloneRequirement);

  const conflicts = getConflictGroups(requirements);

  return {
    overview: originalRequest.trim(),
    confirmedScope,
    exclusions,
    pendingClarifications,
    conflicts
  };
}