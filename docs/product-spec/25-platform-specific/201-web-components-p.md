# Platform UI: web components P (feedback studio, information gap studio, deck doctor, anchored instruction studio, global error boundary)

Grounded in `apps/web/src/components/{FeedbackStudio,InformationGapStudio,DeckDoctorSheet,AnchoredInstructionStudio,GlobalErrorBoundary}.tsx` (read this session).

### PLAT-1416 Feedback studio contract

- **What it does:** FeedbackStudio.tsx (420 lines) is the feedback literacy and formative assessment studio.
- **Repo placement:** `apps/web/src/components/FeedbackStudio.tsx`.
- **Rules:**
  - All computation runs locally against `@learning-hub/core/feedback-studio`: `auditFeedbackAgainstShute`, `calculateFLMetrics`, `classifyFeedbackStatement`, `generateFeedbackFSRSCards`, `getCanonicalFeedbackScenarios`, and the `FeedbackStatementSchema`; the page works fully offline and with AI provider none, per the repo's manual-mode guarantee note, recorded descriptively.
  - The header cites Hattie and Timperley 2007 (four feedback levels and three feedback questions), Kluger and DeNisi 1996 (feedback intervention theory), Shute 2008 (formative feedback guidelines), and Butterfield and Metcalfe 2001 (hypercorrection of high-confidence errors) as the repo's framework notes, recorded descriptively.
  - Metrics display pairs with FeedbackStudioHUD (DISC-893).
- **Acceptance:**
  - [ ] Classifying a feedback statement and auditing against the Shute guidelines work offline.
  - [ ] Generated FSRS cards export from a session.
- **Baseline:** [x] Implemented: `apps/web/src/components/FeedbackStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/feedback-studio`; FeedbackStudioHUD (DISC-893).
- **Cross-references:** DISC-628 pins the test file.
- **Notes:** Local-only compute; no transport calls.

### PLAT-1417 Information gap studio contract

- **What it does:** InformationGapStudio.tsx (918 lines) is the epistemic curiosity and information gap studio.
- **Repo placement:** `apps/web/src/components/InformationGapStudio.tsx`.
- **Rules:**
  - Engine evaluation runs through the hub transport: the mystery catalog via GET `/api/curiosity` and live telemetry via POST `action:metrics`; the pure core engine is mirrored in-browser as the instant optimistic value and the fallback when the API is unreachable, per the repo's manual-mode guarantee note, recorded descriptively. Both compute identical deterministic values, so rendering never changes.
  - The resolution crucible composes its result from resolver-option content with no engine math (historical behavior kept); the engine's own stateful resolution is exposed headless via POST `action:resolve`.
  - The header cites Loewenstein 1994 (curiosity as an aversive awareness gap), Berlyne 1960 and 1966 (collative variables: novelty, complexity, ambiguity, surprise, incongruity), and Kang et al. 2009 (anticipatory curiosity and retention) as the repo's framework notes, recorded descriptively.
  - Metrics display pairs with InformationGapHUD (DISC-898).
- **Acceptance:**
  - [ ] The mystery catalog loads and telemetry posts through the transport seam.
  - [ ] The in-browser fallback matches the API values.
- **Baseline:** [x] Implemented: `apps/web/src/components/InformationGapStudio.tsx` shipped.
- **Dependencies:** `/api/curiosity` route; `@learning-hub/core/curiosity`; InformationGapHUD (DISC-898); transport seam (PLAT-1375).
- **Notes:** The API route is registered in the hub worker for native builds, per the header.

### PLAT-1418 Deck doctor sheet contract

- **What it does:** DeckDoctorSheet.tsx (390 lines) is the linter-driven deck health diagnostic with one-click fixes, surfaced via the Deck Doctor button on Decks and Cards.
- **Repo placement:** `apps/web/src/components/DeckDoctorSheet.tsx`.
- **Rules:**
  - Typed against `DeckDiagnosis` and `DoctorAction` from `@learning-hub/core/doctor`; diagnosis and fixes go through the apiGet/apiSend transport seam (PLAT-1375) with react-query mutations.
  - Renders inside the kit's `Sheet`, keyed by `deckId` (nullable) with an optional deck name.
  - Can hand off into `GenerationPracticeModal` for practice-driven fixes.
  - Cache invalidation uses the shared `queryKeys`.
- **Acceptance:**
  - [ ] Opening the sheet for a deck loads its diagnosis.
  - [ ] A one-click fix mutation applies and invalidates the deck queries.
- **Baseline:** [x] Implemented: `apps/web/src/components/DeckDoctorSheet.tsx` shipped.
- **Dependencies:** `@learning-hub/core/doctor`; `@/lib/query-keys`; transport seam (PLAT-1375).
- **Notes:** Deck data itself flows through the cards repo (DISC-797).

### PLAT-1419 Anchored instruction studio contract

- **What it does:** AnchoredInstructionStudio.tsx (622 lines) is the interactive workbench for anchored instruction and situated problem solving.
- **Repo placement:** `apps/web/src/components/AnchoredInstructionStudio.tsx`.
- **Rules:**
  - Four interactive tabs: macrocontext narrative and embedded clues; sub-goal hierarchy and parameter extraction; what-if sensitivity and constraint stress-testing; mission decision and calibrated FSRS deck.
  - All computation lives in `@learning-hub/core/anchored`: `CANONICAL_MACROCONTEXT_CASES`, `evaluateAnchoredSolution`, `simulateAnchoredSensitivity`, `generateAnchoredFSRSDeck`, typed across `MacrocontextCase`, `AnchoredEvaluation`, and `CalibratedAnchoredDeck`.
  - The header cites CTGV 1990 and Catrambone 1998, and notes the UI signature constraint (mode-aware tokens, zero ghost classes, kit-first), all recorded descriptively.
  - Telemetry display pairs with AnchoredInstructionHUD (DISC-896).
- **Acceptance:**
  - [ ] All four tabs function against the canonical cases.
  - [ ] The calibrated FSRS deck exports from the mission decision tab.
- **Baseline:** [x] Implemented: `apps/web/src/components/AnchoredInstructionStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/anchored`; AnchoredInstructionHUD (DISC-896).
- **Cross-references:** PLAT-1077 pins the test file.
- **Notes:** Core computes, UI displays (PLAT-1375).

### PLAT-1420 Global error boundary contract

- **What it does:** GlobalErrorBoundary.tsx (146 lines) is the top-level crash containment and diagnostic reporter.
- **Repo placement:** `apps/web/src/components/GlobalErrorBoundary.tsx`.
- **Rules:**
  - Catches unhandled render crashes in the React tree, reports the error and component stack to the telemetry service via `reportError`, initializes the global unhandled error handlers via `initGlobalErrorHandlers`, and renders a calm, accessible fallback so the user can retry rendering or reload without data loss.
  - Accepts an optional custom fallback element or render function and an optional `onError` observer callback.
  - Distinct from the widget-level ErrorBoundary (DISC-887): this one sits at the top of the tree.
- **Acceptance:**
  - [ ] An unhandled crash renders the fallback and reports to telemetry.
  - [ ] Retry re-renders the tree without a reload.
- **Baseline:** [x] Implemented: `apps/web/src/components/GlobalErrorBoundary.tsx` shipped.
- **Dependencies:** `@/lib/telemetry`; Button and Callout from the ui kit.
- **Notes:** Widget-level containment stays with DISC-887; this is the last resort.
