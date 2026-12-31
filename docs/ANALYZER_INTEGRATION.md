# Analyzer integration

Mandeep's phrase-extraction module is integrated under the main application's
single `src/` tree:

- `src/analyzer/` contains the matcher and phrase extractor.
- `src/data/rules/` contains the JSON vocabulary and pattern rules.
- `src/types/index.ts` remains the canonical source of core types.

The analyzer uses an intermediate phrase type without an ID while matches are
being collected. `src/analyzer/phraseExtractor.ts` assigns IDs before returning
phrases using the core `ExtractedPhrase` type.

The existing `ruleBasedExtractPhrases` remains the review engine's default
extractor for now. Mandeep's extractor is available from `src/core/index.ts` as
`extractMandeepPhrases` and can be used through dependency injection:

```ts
import { generateBrief, extractMandeepPhrases } from "./core";

const result = generateBrief(clientRequest, {
  extractor: extractMandeepPhrases
});
```

Keeping the original default protects the existing full-clause benchmark while
the vocabulary-based extractor's coverage is expanded and benchmarked.
