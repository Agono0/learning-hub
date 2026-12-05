# Platform: core modules A (agenda, analytics, Anki export, archive limits, boards)

**Status:** reachable - `packages/core/src/agenda.ts` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{agenda.ts,analytics.ts,anki-export.ts,archive-limits.ts,boards.ts}` (read this session).

### PLAT-1600 Agenda merge contract

- **What it does:** `packages/core/src/agenda.ts` (105 lines) merges everything the learner could do next into one prioritized Today list.
- **Repo placement:** `packages/core/src/agenda.ts`.
- **Rules:**
  - Priority order is recorded: exams first (deadlines), then due cards (the daily engine), then unfinished lessons (the header's Zeigarnik note, recorded descriptively), then the supporting loop (focus block, quest, small win); pure module: the dashboard handler gathers the facts, the page renders the list; absent facts produce no items.
- **Acceptance:**
  - [ ] The four-tier priority order holds.
  - [ ] Missing facts degrade gracefully.
- **Baseline:** [x] Implemented: `packages/core/src/agenda.ts` shipped.
- **Dependencies:** None.
- **Notes:** Feeds the dashboard in DISC-901's family.

### PLAT-1601 Analytics transforms contract

- **What it does:** `packages/core/src/analytics.ts` (427 lines) is pure transforms from DB rows (revlog, cards, views, focus_sessions) into display-ready shapes.
- **Repo placement:** `packages/core/src/analytics.ts`.
- **Rules:**
  - No chart library: everything renders as CSS bars and grids on the client; day keys come from `./streaks` helpers.
- **Acceptance:**
  - [ ] Outputs are render-ready without a chart lib.
- **Baseline:** [x] Implemented: `packages/core/src/analytics.ts` shipped.
- **Dependencies:** `./streaks`.
- **Notes:** Serves the analytics handler in PLAT-1465's cohort.

### PLAT-1602 Anki export contract

- **What it does:** `packages/core/src/anki-export.ts` (170 lines) is Anki export: deck to Anki-importable tab-separated text plus the hub's own JSON deck schema.
- **Repo placement:** `packages/core/src/anki-export.ts`.
- **Rules:**
  - `formatAnkiTxt` represents only basic and cloze cards (other formats skip) and pairs with `parseAnkiTxt` for byte-exact round-trips, verified as format(parse(text)) equals text; `exportDeckToJSON` and `parseHubDeckJson` carry every card format losslessly; pure module, zod only.
- **Acceptance:**
  - [ ] Txt export round-trips byte-exact.
  - [ ] JSON carries all formats.
- **Baseline:** [x] Implemented: `packages/core/src/anki-export.ts` shipped.
- **Dependencies:** zod; `./anki` parser.
- **Notes:** Round-trip fidelity is the recorded invariant.

### PLAT-1603 Archive limits contract

- **What it does:** `packages/core/src/archive-limits.ts` (410 lines) is a bounded ZIP reader for untrusted archives (.apkg, .epub).
- **Repo placement:** `packages/core/src/archive-limits.ts`.
- **Rules:**
  - Rejects the naive filter approach because fflate allocates the declared originalSize per accepted entry, so a lying header forces big allocation; instead it parses the central directory itself with input size and entry count enforced and every header structurally validated (overlaps included) before any inflation, then inflates only requested entries through fflate's streaming Inflate.
- **Acceptance:**
  - [ ] No allocation trusts a declared size.
  - [ ] Caps apply to entries actually read.
- **Baseline:** [x] Implemented: `packages/core/src/archive-limits.ts` shipped.
- **Dependencies:** fflate.
- **Notes:** Zip-bomb defense for imports.

### PLAT-1604 Boards engine contract

- **What it does:** `packages/core/src/boards.ts` (381 lines) is board views plus the drag-applies-rule engine over the task model.
- **Repo placement:** `packages/core/src/boards.ts`.
- **Rules:**
  - A board view is an ordered list of columns, each owning a rule chip: a filter (which tasks belong) plus an apply-patch (what dropping sets); dragging is never cosmetic: the drop applies the chip's patch through `applyChip`, so move-to-column and edit-fields can never drift apart; pure functions so every host shares one engine.
  - The header's S3-24 ticket label is recorded descriptively.
- **Acceptance:**
  - [ ] A drop and an edit produce identical state.
- **Baseline:** [x] Implemented: `packages/core/src/boards.ts` shipped.
- **Dependencies:** `./tasks`.
- **Cross-references:** DISC-587 pins the test file.
- **Notes:** Built-in boards need no rows (PLAT-1527).
