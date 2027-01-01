export {
  generateBrief
} from "./reviewEngine";

export type {
  ReviewEngineOptions
} from "./reviewEngine";

export type {
  Brief,
  ProjectBrief,
  Requirement,
  RequirementConflict,
  Question,
  QuestionGenerator,
  ExtractedPhrase,
  PhraseExtractor,
  PhraseSignal,
  RequirementStatus,
  RequirementEffect,
  SourceSpan
} from "../types";

export {
  extractPhrases as extractMandeepPhrases
} from "../analyzer/phraseExtractor";
