# Local Sync Spec Entries - Test Suite A

Local-sync and device-discovery entries for the local-sync lane. Batch 171, file 1 of 3: the web test-suite vein opens - the SP and tasks groups, tasks API safety, cognitive APIs, and Max Focus. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1336 SP integration tests contract

What it does: The sp-* integration test group (18 files): boards, finish-day, impact stars, metrics, planner board, project bookmarks, projects page, schedule page, simple counters, tags page, task detail, tasks batches B/C/D, tasks handlers, tasks page, windowed list, worklog. The handlers integration tests run the batch-A routes (/api/tasks, /api/tasks/[id] plus complete/reopen/duplicate/archive/restore/tags, /api/tasks/bulk, /api/tasks/order) end-to-end against an isolated temp SQLite DB via LEARNING_HUB_DB - no dev data is touched; ensureSchema() creates every table on first open.

Repo placement: `apps/web/tests/sp-*.test.ts` (18 files).

Rules:

- Integration tests run against an isolated temp database, never dev data.
- ensureSchema() creates every table on first open.

Acceptance:

- [x] Full SP surface integration coverage
- [x] Isolated-DB test discipline

Baseline: Implemented. SP integration tests shipped.

Dependencies: tasks handlers DISC-1276 family; migrations PLAT-1841 family (what ensureSchema runs).

Notes: The LEARNING_HUB_DB env override is the isolation mechanism every integration test shares.

### DISC-1337 Task component tests contract

What it does: The task-* component test group (15 files): counter stats, evaluation sheet, focus mode picker, idle dialog, impact lazy loading, indicators, plan-tomorrow, reminders dialog, repeat dialog, shortcuts settings, summary table, tracking indicator, tracking reminder, trash view, view customizer.

Repo placement: `apps/web/tests/task-*.test.ts` (15 files).

Rules:

- One file per task-UI surface; dialogs and indicators each pinned.

Acceptance:

- [x] Fifteen-surface task UI coverage

Baseline: Implemented. Task component tests shipped.

Dependencies: SP components (the surfaces under test); tasks routes DISC-1276 family.

Notes: Dialog-heavy: reminders, repeat, idle and plan-tomorrow each get their own pin.

### DISC-1338 Tasks API safety tests contract

What it does: Three tasks API safety tests. tasks-readonly-routes-safety.test.ts pins a fixed regression: the tasks-* read routes used to export bare handlers, so a bad query made readQuery throw an ApiError nothing caught (a framework 500 instead of the JSON 400 contract), and a regex-valid but impossible date like 2026-99-99 reached toISOString() and threw a RangeError. The routes now go through withRoute and validate real calendar days. tasks-agent-surface and tasks-parent-scope pin the agent surface and parent scoping.

Repo placement: `apps/web/tests/tasks-*.test.ts` (3 files).

Rules:

- Bad queries produce the JSON 400 contract, never a framework 500.
- Dates must be real calendar days, not just regex-shaped.

Acceptance:

- [x] 400-contract and real-date regression pins
- [x] Agent surface and parent scope pins

Baseline: Implemented. Tasks API safety tests shipped.

Dependencies: PLAT-1238 Tasks readonly routes safety contract; PLAT-1705 Web API helpers contract.

Notes: The test header records the exact failure modes it guards against; that history is the spec.

### DISC-1339 Cognitive API tests contract

What it does: The cognitive-* test group (11 files): difficulty-audit API, dual-coding flow API, expansion routes, feynman API, generation API, interleaving API, load studio integration, metacognition-TMR API, pretesting API, structural-invariance API, and the studios integration sweep.

Repo placement: `apps/web/tests/cognitive-*.test.ts` (11 files).

Rules:

- Each cognitive-science API gets a route-level pin; studios get an integration sweep.

Acceptance:

- [x] Eleven-file cognitive API coverage

Baseline: Implemented. Cognitive API tests shipped.

Dependencies: the cognitive engine entries (worked example DISC-1331, SRL DISC-1332, and siblings).

Notes: Route-level pins are what let the engines evolve without breaking the HTTP contract.

### DISC-1340 Max Focus tests contract

What it does: The max-focus-* test group (9 files): allowlist editor, disclosures, exit gate, history UI, integration, notifier, precheck, report card, settings guard.

Repo placement: `apps/web/tests/max-focus-*.test.ts` (9 files).

Rules:

- The disclosures and exit gate each get a dedicated pin (the privacy-sensitive surfaces).

Acceptance:

- [x] Nine-surface Max Focus coverage

Baseline: Implemented. Max Focus tests shipped.

Dependencies: PLAT-1800 accessibility watcher, PLAT-1801 device owner, PLAT-1802 lock task (the bridges under test).

Notes: Exit-gate and disclosures tests exist because those are the surfaces a focus tool must never get wrong.

---

_Batch 171, file 1 of 3. Entries DISC-1336 through DISC-1340. Sources: apps/web/tests file inventory and heads (sp-tasks-handlers-integration.test.ts, tasks-readonly-routes-safety.test.ts), 2026-11-29._
