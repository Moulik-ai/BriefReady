export type RequirementStatus =
  | "confirmed"
  | "unclear"
  | "missing";

export type RequirementEffect =
  | "include"
  | "exclude"
  | "clarify";

export type PhraseSignal =
  | "positive"
  | "negative"
  | "tentative"
  | "vague"
  | "ambiguous";

export interface SourceSpan {
  start: number;
  end: number;
}

export interface ExtractedPhrase {
  id: string;
  phrase: string;
  category: string;
  startIndex: number;
  endIndex: number;
  signal: PhraseSignal;
}

export interface Requirement {
  id: string;
  title: string;
  description: string;
  status: RequirementStatus;
  effect: RequirementEffect;
  sourcePhraseIds: string[];
  sourceSpans: SourceSpan[];
  reason: string;
  conflictWithRequirementIds?: string[];
}

export interface Question {
  id: string;
  text: string;
  priorityScore: number;
  priorityReason: string;
  relatedRequirementIds: string[];
}

export interface Brief {
  originalRequest: string;
  extractedPhrases: ExtractedPhrase[];
  requirements: Requirement[];
  questions: Question[];
  projectBrief: ProjectBrief;
}

export interface ProjectBrief {
  overview: string;
  confirmedScope: Requirement[];
  exclusions: Requirement[];
  pendingClarifications: Requirement[];
  conflicts: RequirementConflict[];
}

export type PhraseExtractor = (
  request: string
) => ExtractedPhrase[];

export interface RequirementConflict {
  id: string;
  title: string;
  description: string;
  requirementIds: string[];
  sourceSpans: SourceSpan[];
}

export type QuestionGenerator = (
  requirements: Requirement[]
) => Question[];