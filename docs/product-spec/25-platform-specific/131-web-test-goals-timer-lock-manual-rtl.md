# Web test-encoded contracts: goals if-then, global timer, lock task, manual mode, markdown RTL

Grounded in `apps/web/tests/{goals-ifthen,global-timer,lock-task,manual-mode-surface,markdown-rtl}.test.ts` (read this session).

### PLAT-1070 Goals if-then fields contract

- **What it does:** tests/goals-ifthen.test.ts (117 lines) pins the structured implementation-intention fields (ifCondition and thenAction, at most 200 chars each) flowing through POST /api/goals and PATCH /api/goals/[id] end-to-end into the goals table.
- **Repo placement:** `apps/web/tests/goals-ifthen.test.ts` over the goals routes.
- **Rules:**
  - The if-then fields are structured columns, not free text in notes; they persist and read back through both create and update.
  - Each field is capped at 200 characters; oversize input is a validation error.
  - The basis (Gollwitzer and Sheeran 2006, effect size 0.65) is cited in the suite; the cap and structure encode that protocol.
  - The suite runs against an isolated temp database (`LEARNING_HUB_DB`); an empty file is enough because `ensureSchema()` creates every table with the new columns and runs migrations on first open.
- **Acceptance:**
  - [ ] A goal created with if-then fields reads them back after PATCH.
  - [ ] A 201-character condition is rejected.
  - [ ] No dev data is touched by the suite.
- **Baseline:** [x] Implemented: `apps/web/tests/goals-ifthen.test.ts` shipped.
- **Dependencies:** DISC-375 (goals repo), PLAT-983.
- **Notes:** Implementation intentions work when they are structured; a notes blob would not be schedulable or checkable.

### PLAT-1071 Global timer wiring contract

- **What it does:** tests/global-timer.test.ts (109 lines) pins the global timer wiring: the widget and chip derive everything from the pure engine, and the device persistence shape is fixed.
- **Repo placement:** `apps/web/tests/global-timer.test.ts` over the timer engine and web wiring.
- **Rules:**
  - The UI derives state from the pure engine functions (`advance`, `describePhase`, `formatClock`, `idleTimerState`, `pauseTimer`, `remainingSeconds`); the widget holds no duplicate timer logic.
  - The wiring contract runs in node with no DOM: vitest pins the engine-to-widget binding directly.
  - Device persistence has a fixed shape; stored timer state from an older shape is handled, not crashed on.
  - Phase descriptions and clock formatting come from the engine so every surface words time the same way.
- **Acceptance:**
  - [ ] Widget state equals engine output for the same inputs.
  - [ ] A legacy stored shape loads without throwing.
  - [ ] Phase wording matches the engine's `describePhase`.
- **Baseline:** [x] Implemented: `apps/web/tests/global-timer.test.ts` shipped.
- **Dependencies:** PLAT-987 (SSR discipline), DISC-511 (focus sessions).
- **Notes:** One engine, many surfaces: the same doctrine as host parity, applied inside one host.

### PLAT-1072 Lock task bridge contract

- **What it does:** tests/lock-task.test.ts (29 lines) pins the Lock Task Mode bridge (M2-11) web behavior: off-Android no-ops and the empty-allowlist guard.
- **Repo placement:** `apps/web/tests/lock-task.test.ts` over `src/platform/lock-task.ts`.
- **Rules:**
  - `lockTaskSupported` is false outside a Tauri Android shell; `startLockTask` and `stopLockTask` are no-ops there, never throws.
  - The empty-allowlist guard: a pin with zero packages can never happen, because the emergency dialer must always be present (M2-15); the guard refuses or repairs an empty allowlist before the native call.
  - The bridge delegates to the Tauri Android implementation when supported; the web half owns only the guards and the no-op behavior.
- **Acceptance:**
  - [ ] Calls off Android resolve without throwing.
  - [ ] An empty allowlist never reaches the native pin call.
- **Baseline:** [x] Implemented: `apps/web/tests/lock-task.test.ts` shipped.
- **Dependencies:** PLAT-1048 (device-owner sibling), DISC-511.
- **Cross-references:** Test-side pair of PLAT-1802 (canonical implementation entry).
- **Notes:** The dialer guarantee is a safety property: lock mode must never wall the user off from emergency calls.

### PLAT-1073 Manual mode surface invariant

- **What it does:** tests/manual-mode-surface.test.ts (67 lines) pins the rule 9 surface invariant (F-09): every AI feature's manual mode must be reachable from the UI.
- **Repo placement:** `apps/web/tests/manual-mode-surface.test.ts`.
- **Rules:**
  - A feature passes if a page wires `useManualMode('<feature>')`, renders the feature's manual envelope, or the feature sits on the documented allowlist.
  - The allowlist is narrow: text-only modes whose manual path is a real person, and the voice tutor, which has its own offline Socratic fallback.
  - The suite scans source files (readFileSync/readdirSync), so an unwired feature fails structurally; it failed before F-09 for `tutor-session-summary` and `nl-search`.
  - Adding an AI feature without wiring its manual mode fails this suite.
- **Acceptance:**
  - [ ] Every AI feature appears wired or allowlisted.
  - [ ] The allowlist contains only the documented entries.
- **Baseline:** [x] Implemented: `apps/web/tests/manual-mode-surface.test.ts` shipped.
- **Dependencies:** PLAT-983 (AI surfaces), PLAT-1034.
- **Notes:** Manual mode is the offline and no-key path for AI features; an unwired one silently strands users without a provider.

### PLAT-1074 Markdown RTL contract

- **What it does:** tests/markdown-rtl.test.ts (31 lines) pins that Markdown blocks follow the direction of their text, using an Arabic fixture through server rendering.
- **Repo placement:** `apps/web/tests/markdown-rtl.test.ts` over `src/ui/Markdown.tsx`.
- **Rules:**
  - Block direction follows content: an Arabic heading, paragraph, list item, quote, and table each render with the right directionality, verified through renderToString.
  - Mixed documents keep per-block direction: an Arabic block and an English item in the same document each get their own direction.
  - Direction is computed at render, not stored; the same markdown renders correctly regardless of the app's UI language.
  - SSR renders the direction attributes; no client-only pass fixes it later.
- **Acceptance:**
  - [ ] The Arabic fixture renders RTL blocks.
  - [ ] An English item inside the same document stays LTR.
  - [ ] SSR output carries the direction.
- **Baseline:** [x] Implemented: `apps/web/tests/markdown-rtl.test.ts` shipped.
- **Dependencies:** PLAT-987, PLAT-1036 (a11y).
- **Notes:** Per-block direction is the difference between supporting RTL text and merely tolerating it.
