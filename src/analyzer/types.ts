import type {
  ExtractedPhrase as CoreExtractedPhrase,
  PhraseSignal
} from "../types";

// Intermediate matches do not need IDs. The phrase extractor assigns
// stable IDs after matching and before returning core-engine phrases.
export type Signal = PhraseSignal;
export type ExtractedPhrase = Omit<CoreExtractedPhrase, "id">;
