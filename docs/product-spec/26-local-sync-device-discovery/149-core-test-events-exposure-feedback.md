# Core test contracts: event bus, ambient exposure, JSON extraction, feedback studio, Feynman

Grounded in `packages/core/tests/{events,exposure,extract-json-linear,feedback-studio,feynman}.test.ts` (read this session).

### DISC-625 Event bus contract

- **What it does:** tests/events.test.ts (179 lines) pins the typed event bus: subscribe and dispatch semantics, unsubscription, once, listener isolation, and the shared HubEventMap bus.
- **Repo placement:** `packages/core/tests/events.test.ts` over `src/events` (`createEventBus`, `eventBus`, `HubEventMap`).
- **Rules:**
  - `emit` delivers the typed payload to every listener in registration order; listenerCount reflects registrations.
  - `on` returns an unsubscribe function; `off` removes only the given listener and is a no-op for unknown ones.
  - `once` fires exactly once and unsubscribes itself; its unsubscribe works even before the first emission.
  - Emitting with no listeners is a silent no-op; eventNames and listenerCount report accurately.
  - Dispatch is synchronous: side effects are visible when emit returns.
  - A throwing listener never breaks the emitter; later listeners still run and the error is logged.
- **Acceptance:**
  - [ ] Registration-order delivery and synchronous dispatch hold.
  - [ ] A throwing listener cannot starve later listeners.
- **Baseline:** [x] Implemented: `packages/core/tests/events.test.ts` shipped.
- **Dependencies:** DISC-454.
- **Cross-references:** Test-side pair of PLAT-1597 (canonical implementation entry).
- **Notes:** Synchronous dispatch is a deliberate simplicity call: ordering and visibility are guaranteed, and async work belongs inside listeners.

### DISC-626 Ambient exposure ledger contract

- **What it does:** tests/exposure.test.ts (84 lines) pins the ambient exposure ledger (Krashen i+1): tokenization, lexical coverage bands, and the spaced-encounter SRS promotion threshold.
- **Repo placement:** `packages/core/tests/exposure.test.ts` over `src/exposure`.
- **Rules:**
  - `tokenizeText` normalizes to unique word stems, filters punctuation and tokens under 3 characters (stop tokens like to and in never appear).
  - `computeLexicalCoverage` classifies 95-98 percent coverage as the optimal i+1 band (96 percent fixture) and under 95 percent as frustration.
  - `isEligibleForSrsPromotion` requires at least 5 encounters across at least 3 distinct days: 5 same-day encounters fail, 5 across 3 days pass, 4 encounters fail.
  - `normalizeExposureToken` strips case and surrounding punctuation only (curly quotes around Synapse normalize, apostrophes inside words stay, punctuation-only input yields empty).
  - `meetsPromotionThreshold` applies the same 5/3 rule to aggregates; invalid timestamps never throw and fail closed (false).
- **Acceptance:**
  - [ ] Coverage bands pin at the 95 percent boundary.
  - [ ] The 5-encounters-3-days rule holds on every pinned case.
- **Baseline:** [x] Implemented: `packages/core/tests/exposure.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1301 (canonical implementation entry).
- **Notes:** Distinct days, not just counts, is the spacing guarantee: cramming encounters into one day never promotes a word into the SRS.

### DISC-627 JSON extraction contract

- **What it does:** tests/extract-json-linear.test.ts (177 lines) pins the AI JSON extractor: balanced-closer matching, linear scanning, and parity with the documented reference scan behavior.
- **Repo placement:** `packages/core/tests/extract-json-linear.test.ts` over `src/ai/json` (`extractJson`, `matchBalancedClosers`, `matchStats`).
- **Rules:**
  - The suite ships a reference implementation of the older step-3 scan (each opener scanned to end of text) so parity and divergence are both testable.
  - Fenced code blocks unwrap before parsing; plain JSON parses directly.
  - Balanced scanning respects strings and escapes: closers inside quoted text never end a match.
  - `matchBalancedClosers` and `matchStats` pin their own fixtures over mixed text.
  - Empty content throws the documented no-content error.
- **Acceptance:**
  - [ ] Extraction succeeds on fenced and unfenced fixtures.
  - [ ] String-aware scanning ignores closers inside quotes.
- **Baseline:** [x] Implemented: `packages/core/tests/extract-json-linear.test.ts` shipped.
- **Dependencies:** DISC-625.
- **Notes:** AI output is untrusted text; the extractor never evals and never assumes the whole response is JSON.

### DISC-628 Feedback studio contract

- **What it does:** tests/feedback-studio.test.ts (390 lines) pins the Feedback Literacy and Formative Assessment engine: Hattie and Timperley level classification, FIT risk detection, Shute guideline audits, level balance, composite metrics, the response loop, timing guidance, and the FSRS-6 bridge.
- **Repo placement:** `packages/core/tests/feedback-studio.test.ts` over `src/feedback-studio`.
- **Rules:**
  - Classification covers all four feedback levels (task, process, self-regulation, self); cue ids are unique with positive weights; the FIT research anchors are documented (mean effect size and negative-intervention fraction constants).
  - The target level mix sums to 1 and keeps self-level feedback rare.
  - `classifyFeedbackStatement` pins one fixture per level, defaults to task with zero confidence when no cue fires, flags declared-level mismatches, and is deterministic across runs.
  - FIT risk detection flags trait praise, normative comparison, content-free praise (only when no informational content is present), and ego-threat language; clean formative feedback reports no risks.
  - Every Shute guideline id is audited exactly once; self-level feedback with FIT risks violates task-focus; a clean three-level formative set passes with high alignment; scores stay within 0..100 on adversarial input.
  - `computeLevelBalanceScore`, `computeSelfFocusSafetyScore`, `calculateFLMetrics`, `suggestFeedbackTiming`, `gradeScenarioResponse`, and `generateFeedbackFSRSCards` pin their fixtures; CANONICAL_FEEDBACK_SCENARIOS validate against FeedbackScenarioSchema with retrievable misconception tags.
- **Acceptance:**
  - [ ] Each level classifies on its fixture and the no-cue default holds.
  - [ ] The Shute audit covers every guideline exactly once.
- **Baseline:** [x] Implemented: `packages/core/tests/feedback-studio.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1416 (canonical implementation entry).
- **Notes:** Self-level praise is treated as a risk surface, not a nicety; the mix target keeping it rare is pinned arithmetic.

### DISC-629 Feynman readability contract

- **What it does:** tests/feynman.test.ts (68 lines) pins the Feynman teach-back engine: syllable estimation, Flesch-Kincaid readability, jargon and causal-marker extraction, and explanation evaluation.
- **Repo placement:** `packages/core/tests/feynman.test.ts` over `src/feynman`.
- **Rules:**
  - `estimateSyllables` pins common words: cat 1, water 2, difficult 3, differentiation at least 5.
  - `computeReadability` on a simple passage yields 3 sentences, grade level under 8, reading ease above 60.
  - `extractJargon` finds domain terms in a Bayesian statistics sentence; `countCausalMarkers` counts connectors like because and consequently.
  - `evaluateFeynmanExplanation` composes the metrics into the diagnostic report, which validates against `feynmanDiagnosticReportSchema`.
- **Acceptance:**
  - [ ] Syllable and readability fixtures match their pinned values.
  - [ ] The diagnostic report parses through its schema.
- **Baseline:** [x] Implemented: `packages/core/tests/feynman.test.ts` shipped.
- **Dependencies:** DISC-620.
- **Notes:** Syllable counting is a heuristic by design; the pins lock the heuristic's known answers rather than pretending linguistic completeness.
