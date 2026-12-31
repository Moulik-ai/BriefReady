import type {
  ExtractedPhrase as CoreExtractedPhrase,
  PhraseSignal
} from "../types";

// Intermediate matches do not need IDs.
// IDs are assigned by phraseExtractor.ts.
export type Signal = PhraseSignal;

export type ExtractedPhrase =
  Omit<CoreExtractedPhrase, "id">;
