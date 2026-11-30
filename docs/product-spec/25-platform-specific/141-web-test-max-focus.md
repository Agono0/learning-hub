# Web test-encoded contracts: max focus family

Grounded in `apps/web/tests/{max-focus-integration,max-focus-settings-guard,max-focus-exit-gate,max-focus-disclosures,max-focus-precheck,max-focus-allowlist-editor,max-focus-notifier,max-focus-report-card,max-focus-history-ui}.test.ts` (read this session).

### PLAT-1120 Max focus handler integration contract

- **What it does:** tests/max-focus-integration.test.ts (331 lines) pins the Max Focus handlers (M2-04/M2-29) end-to-end: start, status, extend, exit, history, the lock columns, the PIN gate, and the reflection-gate conflict mapping.
- **Repo placement:** `apps/web/tests/max-focus-integration.test.ts` over the max-focus handlers.
- **Rules:**
  - Handlers are driven with real Requests against an isolated temp database (the settings-haptics pattern); no dev data is touched.
  - The M2-03 lock columns surface in the responses; the API shows the real lock state.
  - The PIN gate: a wrong PIN and a missing PIN each fail their own way, and the rate limit engages on repeated failures.
  - The reflection-gate conflict maps to its documented status; a session requiring reflection cannot be exited past it.
- **Acceptance:**
  - [ ] Start through history round-trip on a temp db.
  - [ ] Wrong PIN, missing PIN, and rate limit each behave as documented.
  - [ ] The reflection conflict maps correctly.
- **Baseline:** [x] Implemented: `apps/web/tests/max-focus-integration.test.ts` shipped.
- **Dependencies:** DISC-511 (focus lock repo), PLAT-984.
- **Notes:** The PIN gate turns exiting max focus into a deliberate act; the rate limit keeps the PIN unbruteforceable.

### PLAT-1121 Max focus settings guard contract

- **What it does:** tests/max-focus-settings-guard.test.ts (85 lines) pins M2-21: settings are locked while a Max Focus session runs.
- **Repo placement:** `apps/web/tests/max-focus-settings-guard.test.ts` over the settings route guard.
- **Rules:**
  - The settings PUT refuses writes with 423 while a max session runs; GET stays readable.
  - Standard (non-max) focus sessions do NOT lock settings; the guard is max-only.
  - The guard lifts when the session ends, for any unlock reason (the suite exercises battery).
  - The lock state flows through the M2-03 repo setter, so handler and repo agree.
- **Acceptance:**
  - [ ] PUT during a max session is 423.
  - [ ] GET during a max session is 200.
  - [ ] Settings unlock after the session ends.
- **Baseline:** [x] Implemented: `apps/web/tests/max-focus-settings-guard.test.ts` shipped.
- **Dependencies:** PLAT-1120, DISC-511.
- **Notes:** Locking settings is what stops "just weaken the block" as the escape hatch; 423 keeps it readable but not writable.

### PLAT-1122 Max focus exit gate and disclosures contract

- **What it does:** tests/max-focus-exit-gate.test.ts (67 lines) pins the M2-18 exit gate's three states plus the null lock, and max-focus-disclosures.test.ts (60 lines) pins the M2-12/M2-17 disclosure screens.
- **Repo placement:** `apps/web/tests/max-focus-{exit-gate,disclosures}.test.ts`.
- **Rules:**
  - The exit gate renders SSR-safe in all three states plus the null lock; because the vault read is effect-side, the server render shows the honest "checking PIN setup" placeholder rather than guessing.
  - `MAX_FOCUS_PIN_VAULT_KEY` names where the PIN lives; the gate never reads it at render.
  - Disclosure screens: off-Android the helpers are no-ops and the disclosures render nothing (Android-only flow).
  - The privacy copy is shape-pinned: the "content access disabled" and "never wipes" claims cannot silently disappear from the disclosure text.
- **Acceptance:**
  - [ ] All gate states render SSR-side.
  - [ ] Disclosures render nothing off Android.
  - [ ] The pinned privacy claims are present.
- **Baseline:** [x] Implemented: `apps/web/tests/max-focus-{exit-gate,disclosures}.test.ts` shipped.
- **Dependencies:** PLAT-1120, PLAT-987.
- **Notes:** Disclosure copy is consent infrastructure; shape-pinning it means a wording regression is a test failure.

### PLAT-1123 Max focus precheck and allowlist editor contract

- **What it does:** tests/max-focus-precheck.test.ts (55 lines) pins the M2-16 pre-start checklist, and max-focus-allowlist-editor.test.ts (38 lines) pins the M2-22 allowlist editor render contract.
- **Repo placement:** `apps/web/tests/max-focus-{precheck,allowlist-editor}.test.ts`.
- **Rules:**
  - The precheck renders the checklist frame, the what-will-be-blocked chips computed from the resolved allowlist props, an honest pending-audit state (platform detection runs in a client effect), and the explicit confirm toggle that gates the start button.
  - Per-tier granted-versus-needed math is unit-tested in packages/core (M2-32); the web suite pins the render contract only.
  - The allowlist editor renders SSR with a fresh QueryClient: the frame, an honest empty state before data, and the create affordance.
  - CRUD behavior lives in the repo and handler tests; these suites deliberately do not duplicate it.
- **Acceptance:**
  - [ ] Start stays disabled until the confirm toggle.
  - [ ] The editor's empty state renders honestly.
- **Baseline:** [x] Implemented: `apps/web/tests/max-focus-{precheck,allowlist-editor}.test.ts` shipped.
- **Dependencies:** PLAT-1120, DISC-510.
- **Notes:** The confirm toggle makes starting max focus an informed act: you see the block list before you commit.

### PLAT-1124 Max focus notifier, report card and history UI contract

- **What it does:** tests/max-focus-notifier.test.ts (90 lines), max-focus-report-card.test.ts (53 lines), and max-focus-history-ui.test.ts (45 lines) pin the M2-31/M2-34/M2-25 presentation and notification contracts.
- **Repo placement:** `apps/web/tests/max-focus-{notifier,report-card,history-ui}.test.ts`.
- **Rules:**
  - The notifier pins the pure transition/copy contract the Providers-mounted watcher consumes, plus the `max_focus` channel's presence in the Notification Center catalog, the gate every delivery funnels through.
  - The report card pins cap-versus-battery copy, `reportDurationMinutes` math, dismissal, and the two feed paths: window CustomEvent for web hosts, native released event on Tauri (`MAX_FOCUS_REPORT_EVENT`).
  - The history UI pins `EXIT_REASON_LABELS`: one hue per meaning, honest empty state, and loading/error frames.
  - All three render SSR where applicable; effect-side data shows honest placeholders.
- **Acceptance:**
  - [ ] The max_focus channel is in the notification catalog.
  - [ ] Report copy differs for cap versus battery endings.
  - [ ] Each exit reason has its label and tone.
- **Baseline:** [x] Implemented: the three suites shipped under `apps/web/tests/`.
- **Dependencies:** PLAT-1120, DISC-517 (notification center).
- **Notes:** Reason-coded history is how a user audits their own exits; one hue per meaning keeps the audit scannable.
