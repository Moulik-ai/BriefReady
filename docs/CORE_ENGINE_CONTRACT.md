# BriefReady — Core Engine Integration Contract

## 1. Core Engine Responsibility

The core engine accepts a client's project request and produces a structured project brief.

Its output contains:

- Original client request
- Extracted phrases
- Classified requirements
- Missing information
- Contradictions
- Clarification questions
- Confirmed scope
- Explicit exclusions
- Pending clarifications

The core engine must never convert an uncertain assumption into a confirmed requirement.

## 2. Language Extractor Contract

The extractor must implement:

`PhraseExtractor = (request: string) => ExtractedPhrase[]`

Every extracted phrase must contain:

- Unique phrase ID within the request
- Original phrase text
- Category
- Start index
- End index
- Classification signal

Source positions must use zero-based indexing, with the end index exclusive.

The original phrase must match the corresponding substring in the client request.

Supported signals:

- positive
- negative
- tentative
- vague
- ambiguous

## 3. Question Generator Contract

The question generator must implement:

`QuestionGenerator = (requirements: Requirement[]) => Question[]`

Every generated question must contain:

- Unique question ID
- Question text
- Priority score
- Priority reason
- Related requirement IDs

Only unresolved requirements should generate clarification questions.

Questions should avoid unnecessary repetition and preserve links to all related requirements.

## 4. Frontend Contract

The frontend consumes the `Brief` object returned by `generateBrief()`.

It should display:

- Original request
- Extracted requirements
- Confirmed scope
- Exclusions
- Pending clarifications
- Contradictions
- Prioritised questions

When a user edits a requirement, the frontend must update the relevant requirement and derived brief sections consistently.

The frontend must not silently mark an unresolved requirement as confirmed.

## 5. Integration Rules

- Do not directly modify another teammate's module.
- Follow the shared TypeScript interfaces.
- Keep the core engine independent of the UI.
- Keep extraction and question generation replaceable.
- Test modules independently before integration.
- The team lead handles integration and merging.

## 6. Current Implementation Limitations

The current core uses deterministic, rule-based processing.

It does not guarantee unrestricted natural-language understanding.

Semantic interpretation, complex dependency detection, and advanced ambiguity resolution may require improvements to the extraction module.

All integration work must preserve requirement traceability and the distinction between confirmed and unresolved information.