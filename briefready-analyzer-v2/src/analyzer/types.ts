import type {
  ExtractedPhrase as CoreExtractedPhrase,
  PhraseSignal
} from "../types";

// Intermediate matches don't need IDs.
// IDs are assigned later by phraseExtractor.ts.
export type Signal = PhraseSignal;

export type ExtractedPhrase =
  Omit<CoreExtractedPhrase, "id">;
