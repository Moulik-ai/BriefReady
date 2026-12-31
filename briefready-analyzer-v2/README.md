# Analyzer (language processing)
Input: the client's message (string). Call `extractPhrases(message)`.
Output: list of { phrase, category, startIndex, endIndex (exclusive), signal }.
Signals: positive, negative, uncertain, vague.
Responsibility items may overlap content items, so the UI must handle overlapping highlights.
Run checks: `npx tsx check.ts`
Limits: English only; finds only words and patterns in src/data/rules.
Written with AI assistance.
