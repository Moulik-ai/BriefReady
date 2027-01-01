# BriefReady engine and UI integration

## The connected flow

The React application imports `analyzeRequest` from `src/engine/index.ts`. For normal requests, that function calls `analyzeWithCore()` in `src/engine/coreAdapter.ts`, which invokes the canonical `generateBrief()` function from `src/core/reviewEngine.ts`. The adapter maps core requirements to the UI's `Item` model and core questions to the UI's `Question` model. It preserves source spans, exclusions, priority scores, reasons, and links to all related requirements.

The UI remains responsible for review interactions, edits, manual additions, question reordering, reply previews, explicit approval, and brief/checklist rendering. It no longer uses the narrow website pattern list as the general-purpose analyser.

## Academy sample compatibility

The football-academy example is intentionally routed through the existing website-specific workflow. That path contains scenario-specific behaviour for booking a trial, callback vs live slot choices, and the live-slot maintenance follow-up. Other domains use the shared core engine.

## Question improvements

The core gap detector now adds gaming-PC website questions only when the request contains gaming-PC context. It asks about the site's primary visitor action, catalogue information ownership, and ongoing catalogue/stock maintenance. It asks about payments and delivery only when online selling is implied, and asks about component compatibility only when a PC configurator/custom-build flow is mentioned.

Questions are intent-grouped and prioritised. A grouped question carries all of its related item IDs into the UI; approving the reply resolves the full group rather than leaving hidden unresolved items behind. Date conflicts are grouped into one clarification question.

## Local verification

From the repository root, run:

```bash
npm install
npm test -- --run
npm run lint
npm run build
```

The gaming-PC integration tests cover the conditional gaps and grouped-question approval. The academy tests continue to cover the special booking demo.
