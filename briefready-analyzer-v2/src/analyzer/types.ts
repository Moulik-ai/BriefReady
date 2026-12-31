export type PhraseSignal =
  | "positive"
  | "negative"
  | "tentative"
  | "vague"
  | "ambiguous";

export type Signal = PhraseSignal;

export interface ExtractedPhrase {
  id: string;
  phrase: string;
  category: string;
  startIndex: number;
  endIndex: number;
  signal: PhraseSignal;
}
