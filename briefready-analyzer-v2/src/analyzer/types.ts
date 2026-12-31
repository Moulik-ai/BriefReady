export type PhraseSignal = "positive" | "negative" | "uncertain" | "vague";

export interface ExtractedPhrase {
  phrase: string;
  category: string;
  startIndex: number;
  endIndex: number; 
  signal: PhraseSignal;
}
