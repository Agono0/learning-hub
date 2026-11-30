# Platform UI: web components N (universal ingest, implementation intentions, timer chip, max focus allowlist editor, max focus history)

Grounded in `apps/web/src/components/{UniversalIngestStudio,ImplementationIntentionsStudio,TimerChip,MaxFocusAllowlistEditor,MaxFocusSessionHistory}.tsx` (read this session).

### PLAT-1406 Universal ingest studio contract

- **What it does:** UniversalIngestStudio.tsx (553 lines) is the multi-modal card extraction and curation workbench.
- **Repo placement:** `apps/web/src/components/UniversalIngestStudio.tsx`.
- **Rules:**
  - Supports lecture transcripts, academic papers, syntax codebases, and markdown study notes as input modes.
  - All server access goes through the apiGet/apiSend transport seam (PLAT-1375) with react-query mutations for extraction and save flows.
  - Extracted cards are curated in the workbench (edit, copy, delete) before being saved into a deck.
- **Acceptance:**
  - [ ] Each input mode produces reviewable candidate cards.
  - [ ] Saving writes the curated cards into the chosen deck.
- **Baseline:** [x] Implemented: `apps/web/src/components/UniversalIngestStudio.tsx` shipped.
- **Dependencies:** apiGet/apiSend transport seam (PLAT-1375); Badge, Button, Callout, IconButton from the ui kit.
- **Cross-references:** PLAT-1229 pins the test file.
- **Notes:** Card persistence flows through the cards repo (DISC-797).

### PLAT-1407 Implementation intentions studio contract

- **What it does:** ImplementationIntentionsStudio.tsx (420 lines) is the implementation intentions and habit formation studio.
- **Repo placement:** `apps/web/src/components/ImplementationIntentionsStudio.tsx`.
- **Rules:**
  - All computation runs locally against `@learning-hub/core/implementation-intentions`: `evaluatePlanQuality`, `generateIIFSRSCards`, `getCanonicalPlanTemplates`, `instantiateTemplate`, `projectAutomaticity`, the `IfThenPlanSchema`, and the `OBSTACLE_LIBRARY`; fully usable offline and with AI provider none.
  - The header cites Gollwitzer 1999 and Gollwitzer and Sheeran 2006 (if-then plans, effect size about 0.65), Lally et al. 2009 (asymptotic automaticity growth, median 66 days to 95%, range 18-254), and Oettingen and Gollwitzer 2010 (MCII) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A plan built from a template evaluates and can export FSRS cards.
  - [ ] The studio works fully offline.
- **Baseline:** [x] Implemented: `apps/web/src/components/ImplementationIntentionsStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/implementation-intentions`.
- **Cross-references:** PLAT-1090 pins the test file.
- **Notes:** No network calls; the offline guarantee is stated in the header.

### PLAT-1408 Timer chip contract

- **What it does:** TimerChip.tsx (42 lines) is the compact global-timer indicator in the app chrome (desktop sidebar top and mobile header).
- **Repo placement:** `apps/web/src/components/TimerChip.tsx`.
- **Rules:**
  - Renders nothing while idle so the chrome stays calm; while running it is a live link to `/focus` showing the phase and the drift-free remaining clock.
  - Visible only when the phase is neither `idle` nor `awaiting_break`.
  - The clock text updates every second, so it is intentionally not an aria-live region; the link's accessible name carries the full state (phase label plus remaining time plus open Focus).
  - State comes from `useGlobalTimer`.
- **Acceptance:**
  - [ ] The chip is hidden while idle and appears when a focus phase starts.
  - [ ] The accessible name announces phase and remaining time.
- **Baseline:** [x] Implemented: `apps/web/src/components/TimerChip.tsx` shipped.
- **Dependencies:** `@/lib/use-global-timer`.
- **Notes:** The accessibility trade-off is documented in the header.

### PLAT-1409 Max focus allowlist editor contract

- **What it does:** MaxFocusAllowlistEditor.tsx (323 lines) creates, renames, deletes, and sets-default the Max Focus allowlist presets, and edits domains plus desktop apps per preset.
- **Repo placement:** `apps/web/src/components/MaxFocusAllowlistEditor.tsx`.
- **Rules:**
  - Rows come from `GET /api/focus/allowlists` (repo table `focus_allowlists`) with id, name, domains, apps, and isDefault.
  - A preset chosen at session start is frozen into the lock's snapshot, so edits here only affect future sessions.
  - The focus page's preset picker consumes the same rows.
  - The header references the repo's M2-22 milestone label, recorded descriptively.
- **Acceptance:**
  - [ ] Creating, renaming, deleting, and setting a default preset round-trip through the API.
  - [ ] Editing a preset mid-session does not change the active lock snapshot.
- **Baseline:** [x] Implemented: `apps/web/src/components/MaxFocusAllowlistEditor.tsx` shipped.
- **Dependencies:** `/api/focus/allowlists` route; apiGet/apiSend transport seam (PLAT-1375).
- **Notes:** Snapshot freezing is the key consistency rule.

### PLAT-1410 Max focus session history contract

- **What it does:** MaxFocusSessionHistory.tsx (144 lines) renders the Max Focus session history list.
- **Repo placement:** `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Rules:**
  - Rows come from `GET /api/focus/max/history` with id, startedAt, endedAt (nullable), plannedMinutes, actualMinutes (nullable), task, state, exitReason, and tier; the UI renders a subset.
  - Exit records carry their own id and sessionId link.
  - Loading, error, and empty states use the kit's Skeleton, Callout, and EmptyState.
- **Acceptance:**
  - [ ] Sessions render with planned vs actual minutes and exit reason.
  - [ ] Empty history shows the kit EmptyState.
- **Baseline:** [x] Implemented: `apps/web/src/components/MaxFocusSessionHistory.tsx` shipped.
- **Dependencies:** `/api/focus/max/history` route; apiGet transport seam (PLAT-1375).
- **Notes:** Read-only; no mutations from this component.
