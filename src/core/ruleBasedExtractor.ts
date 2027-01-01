import type {
  ExtractedPhrase,
  PhraseSignal
} from "../types";

const ACTION_VERBS = [
  "build",
  "create",
  "develop",
  "design",
  "implement",
  "make",
  "add",
  "include",
  "show",
  "display",
  "provide",
  "support",
  "allow",
  "enable",
  "let",
  "track",
  "manage",
  "send",
  "generate",
  "automate",
  "integrate",
  "connect",
  "store",
  "export",
  "import",
  "analyze",
  "analyse",
  "monitor",
  "schedule",
  "organize",
  "organise",
  "publish",
  "launch",
  "go live",
  "deploy",
  "release",
  "deliver",
  "book",
  "collect",
  "accept",
  "process",
  "search",
  "filter",
  "upload",
  "download",
  "edit",
  "delete",
  "update",
  "view",
  "share",
  "notify",
  "calculate",
  "recommend",
  "compare",
  "teach",
  "record",
  "report",
  "translate"
];

const ACTION_PATTERN = ACTION_VERBS.join("|");

const NEGATIVE_PATTERN =
  /\b(?:do not|don't|does not|doesn't|must not|mustn't|should not|shouldn't|exclude|avoid|no need for|not required|without)\b|\bno\s+(?!later than|more than|less than|sooner than)[a-z][\w-]*(?:\s+[a-z][\w-]*){0,3}/i;

const TENTATIVE_PATTERN =
  /\b(?:might|may|maybe|possibly|perhaps|considering|thinking about|not sure whether)\b|\b(?:we|i)\s+could\s+(?:add|include|build|create|support|integrate)\b/i;

const BOOKING_PATTERN =
  /\b(?:book|booking|reserve|reservation)\b/i;

const BOOKING_DETAILS_PATTERN =
  /\b(?:directly|online|callback|request form|calendar|instant|specific time)\b/i;

function getSignal(phrase: string): PhraseSignal {

  if (TENTATIVE_PATTERN.test(phrase)) {
    return "tentative";
  }

  if (NEGATIVE_PATTERN.test(phrase)) {
    return "negative";
  }

  if (
    BOOKING_PATTERN.test(phrase) &&
    !BOOKING_DETAILS_PATTERN.test(phrase)
  ) {
    return "ambiguous";
  }

  return "positive";
}

function isRequirement(phrase: string): boolean {

  const startsWithAction = new RegExp(
    `^\\s*(?:${ACTION_PATTERN})\\b`,
    "i"
  );

  const hasRequestLanguage =
    /\b(?:i|we)\s+(?:need|want|would like|would love|plan to|expect|require|will)\b/i
      .test(phrase) ||

    /\b(?:please|should|must|need to|want to|have to|can you|could you)\b/i
      .test(phrase) ||

    /\b[\w-]+\s+(?:can|should|must|need to|will be able to)\b/i
      .test(phrase);

  return (
    startsWithAction.test(phrase) ||
    hasRequestLanguage ||
    NEGATIVE_PATTERN.test(phrase) ||
    TENTATIVE_PATTERN.test(phrase)
  );
}

function splitIntoClauses(request: string): {
  phrase: string;
  startIndex: number;
  endIndex: number;
}[] {

  const clauses: {
    phrase: string;
    startIndex: number;
    endIndex: number;
  }[] = [];

  const sentencePattern = /[^.!?;\n]+/g;

  let sentenceMatch: RegExpExecArray | null;

  while (
    (sentenceMatch = sentencePattern.exec(request)) !== null
  ) {

    const sentence = sentenceMatch[0];
    const sentenceStart = sentenceMatch.index;

    const separatorPattern = new RegExp(
        `(?:,\\s*|\\s+\\b(?:and|but|also)\\b\\s+|\\s+(?=without\\b|no\\b))(?=(?:${ACTION_PATTERN})\\b|(?:we|i)\\s+(?:need|want|would like|plan to|require)\\b|(?:do not|don't|no|not|without|might|may|maybe|perhaps|possibly|considering|thinking about)\\b)`,
        "gi"
    );

    let clauseStart = 0;
    let separatorMatch: RegExpExecArray | null;

    while (
      (separatorMatch = separatorPattern.exec(sentence)) !== null
    ) {

      const rawClause = sentence.slice(
        clauseStart,
        separatorMatch.index
      );

      const trimmedClause = rawClause.trim();

      if (trimmedClause) {

        const leadingSpaces =
          rawClause.length - rawClause.trimStart().length;

        const startIndex =
          sentenceStart + clauseStart + leadingSpaces;

        clauses.push({
          phrase: trimmedClause,
          startIndex,
          endIndex: startIndex + trimmedClause.length
        });
      }

      clauseStart =
        separatorMatch.index + separatorMatch[0].length;
    }

    const rawClause = sentence.slice(clauseStart);
    const trimmedClause = rawClause.trim();

    if (trimmedClause) {

      const leadingSpaces =
        rawClause.length - rawClause.trimStart().length;

      const startIndex =
        sentenceStart + clauseStart + leadingSpaces;

      clauses.push({
        phrase: trimmedClause,
        startIndex,
        endIndex: startIndex + trimmedClause.length
      });
    }
  }

  return clauses;
}

export function ruleBasedExtractPhrases(
  request: string
): ExtractedPhrase[] {

  const clauses = splitIntoClauses(request);

  const extractedPhrases: ExtractedPhrase[] = [];


  for (const clause of clauses) {

    const phrase = clause.phrase;

    if (!isRequirement(phrase)) {
      continue;
    }

    extractedPhrases.push({
      id: `phrase-${extractedPhrases.length + 1}`,
      phrase,
      category: "general",
      startIndex: clause.startIndex,
      endIndex: clause.endIndex,
      signal: getSignal(phrase)
    });
  }

  return extractedPhrases;
}