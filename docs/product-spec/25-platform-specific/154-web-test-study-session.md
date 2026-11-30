# Web test contracts: study planner matrix, study session API, CLI args, and form

Grounded in `apps/web/tests/{study-planner-matrix-integration,study-session-api,study-session-cli-args,study-session-form}.test.ts` (read this session).

### PLAT-1184 Study planner matrix suite contract

- **What it does:** tests/study-planner-matrix-integration.test.ts (59 lines) pins the study-plan handler end to end: build, save, retrieve, and export of a weekly study plan including ICS format.
- **Repo placement:** `apps/web/tests/study-planner-matrix-integration.test.ts` over `src/server/handlers/study-plan/route` (GET, POST, DELETE).
- **Rules:**
  - POST builds and saves a weekly plan from weeklyMinutes and a restDay (240 minutes, Sunday rest fixture), returning 200.
  - GET retrieves the saved plan; DELETE clears it.
  - The plan exports in ICS format for calendar import.
- **Acceptance:**
  - [ ] The build-save-retrieve-export chain round-trips one plan.
- **Baseline:** [x] Implemented: `apps/web/tests/study-planner-matrix-integration.test.ts` shipped.
- **Dependencies:** PLAT-1149, DISC-655.
- **Notes:** ICS export reuses the writer half of the calendar contract (DISC-655 covers the reader).

### PLAT-1185 Study session API suite contract

- **What it does:** tests/study-session-api.test.ts (235 lines) pins the study session preview API: a read-only, bounded card picker with parameter validation, the funnel, labels, assumptions, the start link, stale-set detection, and a never-writes guarantee.
- **Repo placement:** `apps/web/tests/study-session-api.test.ts` over `src/server/handlers/study-session/preview/route` and `src/server/handlers/review/card-ids`, against an isolated temp database.
- **Rules:**
  - Parameter parsing and validation reject bad filters; bounds cap the selection.
  - The response reports the selection funnel (how many cards survived each filter), labels, and assumptions.
  - The start link hands the selection to the review explicit-card-ids path (PLAT-1141).
  - Stale-set detection flags a preview whose underlying cards changed.
  - Reading never writes: preview calls leave the database untouched.
- **Acceptance:**
  - [ ] Funnel counts and bounds hold on the seeded fixture.
  - [ ] A stale selection is detected and flagged.
- **Baseline:** [x] Implemented: `apps/web/tests/study-session-api.test.ts` shipped.
- **Dependencies:** PLAT-1141, PLAT-1136.
- **Notes:** Same read-only posture as the readiness forecast (PLAT-1136): previews are free to run because they cannot mutate.

### PLAT-1186 Study session CLI args suite contract

- **What it does:** tests/study-session-cli-args.test.ts (53 lines) pins `parseStudySessionArgs`: flags turn into the object core validates, and the result passes through `parseStudySessionFilter`.
- **Repo placement:** `apps/web/tests/study-session-cli-args.test.ts` over `cli/src/commands/study-session` and `@learning-hub/core` (`parseStudySessionFilter`).
- **Rules:**
  - Comma lists parse for decks, tags, and states (with optional spaces); numeric flags parse for min-lapses, recall-below, due-by, and limit; sort takes its named values (lowest-recall fixture).
  - The parsed object is exactly what `parseStudySessionFilter` validates: no CLI-only shapes.
- **Acceptance:**
  - [ ] Every flag lands in the core-validated object with its pinned value.
- **Baseline:** [x] Implemented: `apps/web/tests/study-session-cli-args.test.ts` shipped.
- **Dependencies:** PLAT-1137, PLAT-1185.
- **Notes:** Same one-grammar-two-doors doctrine as readiness (PLAT-1137): the CLI cannot express a filter the API would reject.

### PLAT-1187 Study session form suite contract

- **What it does:** tests/study-session-form.test.ts (76 lines) pins the study session form: the session cap parity with core, the default query, query building, labels, and the empty-form semantics.
- **Repo placement:** `apps/web/tests/study-session-form.test.ts` over `src/components/study-session/types` (`EMPTY_FORM`, `MAX_SESSION_CARDS`, `buildSessionQuery`, `dueLabel`, `emptiedBy`, `pct`) and `@learning-hub/core` (`STUDY_SESSION_LIMITS`).
- **Rules:**
  - MAX_SESSION_CARDS equals STUDY_SESSION_LIMITS.maxCards: the form cap and the core cap cannot drift.
  - The default query builds as sort most-overdue with limit 20.
  - `buildSessionQuery` maps form state to the validated query object; `emptiedBy` reports which filter emptied a selection.
  - `dueLabel` and `pct` pin their display fixtures.
- **Acceptance:**
  - [ ] The cap parity assertion holds (form equals core).
  - [ ] Default form state produces the pinned default query.
- **Baseline:** [x] Implemented: `apps/web/tests/study-session-form.test.ts` shipped.
- **Dependencies:** PLAT-1186, PLAT-1185.
- **Notes:** Cap parity is enforced by an assertion, not a comment; a core limit change fails this suite immediately.
