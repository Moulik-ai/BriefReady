# BriefReady

BriefReady turns a client's website request into an editable brief, a delivery checklist, and the questions worth asking before quoting.

Built for freelancers and small delivery teams. Everything runs locally in the browser tab: there is no backend, database, login, analytics, or external API call. Pasted text lives in React state only and is rejected (not truncated) if it exceeds 4,000 characters.

## Tools

- **Runtime:** React 19 (`react`, `react-dom` only — no UI kit, router, Tailwind, or NLP library)
- **Build & dev:** Vite 8
- **Language:** TypeScript 7 (`verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`)
- **Linting:** Oxlint
- **Tests:** Vitest
- **Styling:** Plain CSS with custom properties, Liquid Glass frosted surfaces (`backdrop-filter`), Light / Dark / Knight industrial-architectural themes (in React state only), scroll & view animations (respecting `prefers-reduced-motion`), and `Oxanium` + `Chakra Petch` fonts (matching the square, hi-tech geometric style of Practive)

## Architecture

### `src/engine/` (pure TypeScript, no React)

All analysis and state derivation live in `src/engine/`:

- `types.ts` — `Status`, `Category`, `Item`, `Question`, `EngineState`, `ProposedChange`, and `DerivedBrief`.
- `rules.json` — configurable phrase patterns, negation/tentative/vague word lists, website checklist rules, question templates, priority weights, and the football academy sample with preset replies A and B.
- `analyzer.ts` — deterministic single-pass pipeline:
  1. Split input into clauses while preserving exact character offsets into the original string.
  2. Extract pages, features, content, dates, owners, and limits with exact offsets.
  3. Classify each match using its whole clause (`no`, `without`, `don't need` → `excluded`; `maybe`, `might`, `if possible`, `ASAP`, `soon` → `unclear`).
  4. Detect contradictions inside a decision group (for example, two different launch dates) — both stay visible and unclear with one question asking which applies.
  5. Check the website checklist (launch date, schedule owner, photo supplier, booking method) only where relevant to the request.
  6. Keep ambiguous requests such as `"book a trial"` unclear without adding a callback form or live booking until approved.
  7. When live booking is approved, add a follow-up question asking who keeps the open slots up to date.
  8. Sort questions by `tasksAffected` then `deadlineRisk` descending (`booking-method` 3/1, `slot-upkeep` 2/0, `launch-date` 1/2, `schedule-owner` 1/1), with manual move up/down overrides.
  9. Derive brief, checklist, exclusions, and open items from a single `EngineState` object. Only confirmed or approved, non-excluded items enter the checklist. Re-analysing edited source text clears approval on any item whose source phrase or enclosing clause changed.
- `analyzer.test.ts` — Vitest suite covering the academy sample, preset replies A and B, negation exclusions, launch-date contradictions, `"Book a trial."`, offset slicing, HTML snippets as plain text, 4,000-character rejection, approval clearing on edit, and manual question reordering.

> Note: Existing teammate modules under `src/core/`, `src/questions/`, and `src/types/` remain untouched alongside `src/engine/`.

### UI (`src/components/`, `src/utils/`, `src/App.tsx`)

Single-page layout with anchor navigation (`Paste`, `Review`, `Ask`, `Brief`), sticky header, Reset button, full-width alternating `--paper` and `--mist` bands, solid `--blue` hero with yellow sample note, native `<details>` FAQ, and `BriefReady by BuildOps` footer.

- `PasteSection.tsx` — client message textarea, live character count, rejection message above 4,000 characters, `"Stays in this tab"` note.
- `ReviewSection.tsx` — plain-text message renderer with interactive highlight buttons (yellow mark for confirmed, dashed underline for unclear, strikethrough for excluded, always paired with status text) linked to an editable Status/Detail table and manual text-selection add form.
- `AskSection.tsx` — ranked questions with move up/down, copy top/all, `"Client replied"` area (with booking radio choices and preset replies A/B when the academy example is loaded), and explicit Approve preview before applying changes.
- `BriefSection.tsx` — editable brief, deliverable checklist with checkboxes, `"To be confirmed"` and `"Excluded"` lists, copy brief/checklist buttons.
- `CopyFallback.tsx` & `src/utils/clipboard.ts` — falls back to a pre-selected readonly `<textarea>` when clipboard access is unavailable.
- `src/utils/segments.ts` — non-overlapping segment builder for safe plain-text rendering (never uses `dangerouslySetInnerHTML`).

All component files export only components.

## Commands

```powershell
npm install
npm run dev
npm run lint
npx vitest run
npm run build
npm run preview
```

## Deploy

Deploy directly to **Vercel** or **Netlify** as a static site (no environment variables required):

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
