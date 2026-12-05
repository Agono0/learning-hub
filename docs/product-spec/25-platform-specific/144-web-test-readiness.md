# Web test contracts: exam readiness forecast (API, CLI, components) and review page a11y/RTL

Grounded in `apps/web/tests/{readiness-api,readiness-cli-args,readiness-components,review-bidi,review-setup-a11y}.test.ts` (read this session).

### PLAT-1136 Readiness API suite contract

- **What it does:** tests/readiness-api.test.ts (134 lines) pins GET /api/readiness as a read-only forecast of card recall on an exam date: query validation, the two ways to name an exam, baseline and scenario reported apart, assumptions on every report, and zero writes.
- **Repo placement:** `apps/web/tests/readiness-api.test.ts` over `src/server/handlers/readiness/route` and `@learning-hub/db`.
- **Rules:**
  - With no exam chosen, the endpoint lists saved exam anchors (200, ok, exams include seeded titles).
  - With `examId`, the report carries target title, overall cards and unseen counts, the plan echo, per-deck rows, and a confidence level; plannedRecall is never below baselineRecall.
  - Assumptions travel in `report.assumptions` and are mirrored into `review.assumptions`; they state the forecast is not validated exam scores.
  - `plan=none` makes plannedRecall equal baselineRecall exactly; ad-hoc `date` plus `title` with `plan=capacity&perDay` echoes `{ kind: 'capacity', perDay }` and reports daysLeft.
  - `deckIds` restricts the report; an unknown deck id yields zero cards, not an error.
  - `budget` caps the review-gain list, which is sorted by descending gain; meanRecallAfter never falls below meanRecallBefore.
  - A past date marks `expired: true`, daysLeft 0, and an empty review top list.
  - Bad input returns 400 (`examId=0`, non-numeric ids, bad date, unknown plan, target 2, malformed deckIds) and an unknown exam returns 404.
  - Several reads leave the cards and examDates tables byte-identical (snapshot compare before and after).
- **Acceptance:**
  - [ ] A saved exam report separates baseline from scenario and carries assumptions twice.
  - [ ] The capacity plan echoes and a past exam expires.
  - [ ] Read-only invariant holds across repeated calls.
- **Baseline:** [x] Implemented: `apps/web/tests/readiness-api.test.ts` shipped.
- **Dependencies:** PLAT-983, PLAT-1030, DISC-330.
- **Notes:** The never-writes snapshot is the strongest guard in the file; it freezes the whole table state, not just row counts.

### PLAT-1137 Readiness CLI args suite contract

- **What it does:** tests/readiness-cli-args.test.ts (46 lines) pins `parseReadinessArgs` so the CLI accepts exactly the API's query grammar with the same defaults and rejects the same bad inputs.
- **Repo placement:** `apps/web/tests/readiness-cli-args.test.ts` over `cli/src/commands/readiness`.
- **Rules:**
  - Defaults match the API: with only `--date`, plan is `on-schedule`, perDay 20, target 0.85, budget 20.
  - `--exam` wins over `--date`: when both are given, examId is set and date is undefined.
  - `--decks` parses a comma list with optional spaces into a number array; `--plan` and `--per-day` parse through.
  - Rejections mirror the API: target below 0.5 or at 1, plan `cram`, perDay above 1000, negative budget, non-numeric deck list, `--exam 0`, and no arguments at all each throw.
- **Acceptance:**
  - [ ] Defaults and rejections agree with the API contract entry (PLAT-1136).
  - [ ] `--exam` precedence over `--date` holds.
- **Baseline:** [x] Implemented: `apps/web/tests/readiness-cli-args.test.ts` shipped.
- **Dependencies:** PLAT-1136.
- **Notes:** One grammar, two front doors; drift between CLI and API defaults is what this suite exists to catch.

### PLAT-1138 Readiness components suite contract

- **What it does:** tests/readiness-components.test.ts (99 lines) pins the server-rendered readiness UI: percentage formatting, the gauge's two-value copy, clamped bar widths, the group table, and the assumptions block's data-sufficiency framing.
- **Repo placement:** `apps/web/tests/readiness-components.test.ts` over `src/components/readiness/{AssumptionsBlock,ReadinessGauge,ReadinessTable,types}`.
- **Rules:**
  - `pct` rounds to whole percents: 0.6149 renders 61%, 1 renders 100%, 0 renders 0%.
  - ReadinessGauge shows both values as text with their framings: baseline under the stop-reviewing-today copy and planned under the review-scenario copy; it counts studied cards and states that new cards are not counted as forgotten.
  - The new-card note disappears when unseen is 0.
  - Bar widths are clamped to the rendered percentage (0.333 yields width 33%, planned 1 yields width 100%, target 0.9 yields marker at left 90%).
  - ReadinessTable renders one row per group with planned and if-you-stop percents plus the cards/new counts; an empty row set renders nothing (empty string).
  - AssumptionsBlock lists every assumption as a list item and labels confidence as data sufficiency (History: low), never as an interval or guarantee.
- **Acceptance:**
  - [ ] Gauge renders both framings and suppresses the new-card note at zero unseen.
  - [ ] Table with no rows renders the empty string, not a shell.
- **Baseline:** [x] Implemented: `apps/web/tests/readiness-components.test.ts` shipped.
- **Dependencies:** PLAT-1136, PLAT-987.
- **Notes:** The confidence framing is deliberate copy policy: the app says how much data it has, not how sure the future is.

### PLAT-1139 Review page bidirectional text suite contract

- **What it does:** tests/review-bidi.test.ts (21 lines) pins `dir="auto"` on every card-face text block of the Review page so Arabic, English, and mixed user content picks direction per block from its first strong character.
- **Repo placement:** `apps/web/tests/review-bidi.test.ts` reads `app/review/page.tsx` as source (no DOM render).
- **Rules:**
  - The basic front face carries `dir="auto"` on its styled text container.
  - The basic back face carries `dir="auto"`.
  - The cloze text block carries `dir="auto"` on its leading-loose container.
  - The typein and mcq question blocks each carry `dir="auto"` (exactly two matches of the question container pattern).
  - The scope is card faces only: the surrounding chrome stays LTR and the suite explicitly does not claim full RTL layout.
- **Acceptance:**
  - [ ] All five card-face containers match their pinned patterns in page source.
- **Baseline:** [x] Implemented: `apps/web/tests/review-bidi.test.ts` shipped.
- **Dependencies:** PLAT-987.
- **Notes:** A source-contract test: it reads the page file and matches strings, so a refactor that drops one `dir="auto"` fails immediately.

### PLAT-1140 Review setup accessibility suite contract

- **What it does:** tests/review-setup-a11y.test.ts (28 lines) pins the accessibility contract of the Review setup screen at source level: a programmatic name for the session-size input, pressed state on every toggle-style choice, and exactly one primary start action.
- **Repo placement:** `apps/web/tests/review-setup-a11y.test.ts` reads `app/review/page.tsx` as source (the page needs full app providers, so no DOM render).
- **Rules:**
  - The session-size input has an aria-label naming it as the session size in cards.
  - Every toggle-style choice exposes aria-pressed: the all-decks chip, each deck chip, each multi-deck chip, and each session mode.
  - Exactly one Start session button with the primary zap icon exists on the setup screen.
- **Acceptance:**
  - [ ] The four aria-pressed bindings and the session-size aria-label are present in page source.
  - [ ] The Start session pattern matches exactly once.
- **Baseline:** [x] Implemented: `apps/web/tests/review-setup-a11y.test.ts` shipped.
- **Dependencies:** PLAT-1139.
- **Notes:** Guards the fixes from an independent source review of the redesign; pinned at source level so provider-free CI can enforce them.
