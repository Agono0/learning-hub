# Core test contracts: tasks B (order, priority, repeat, search, short syntax)

Grounded in `packages/core/tests/{tasks-order,tasks-priority,tasks-repeat,tasks-search,tasks-short-syntax}.test.ts` (read this session).

### DISC-708 Tasks order contract

- **What it does:** tests/tasks-order.test.ts (87 lines) pins the ordering math: dense renumbering, drag moves, keyboard nudges, insert/remove, and the partial order patch (S3-60).
- **Repo placement:** `packages/core/tests/tasks-order.test.ts` over the order module (applyOrder, densify, insertAt, moveTo, nudge).
- **Rules:**
  - densify renumbers sparse positions to a dense sequence.
  - moveTo and nudge implement drag and keyboard reordering; insertAt places new items.
  - applyOrder applies a partial order patch without touching unlisted items.
- **Acceptance:**
  - [ ] Partial patches leave unlisted positions unchanged.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-order.test.ts` shipped.
- **Dependencies:** PLAT-1156.
- **Notes:** The partial-patch rule is what keeps two clients reordering different parts of a list from clobbering each other.

### DISC-709 Tasks priority contract

- **What it does:** tests/tasks-priority.test.ts (105 lines) pins the priority model: ranks, tag strategies (max wins, never lowers), stable urgent-first sorting, and badge labels (S3-64).
- **Repo placement:** `packages/core/tests/tasks-priority.test.ts` over `src/tasks` and the priority module (compareByEffectivePriority, effectivePriority, priorityBadge, priorityRank).
- **Rules:**
  - priorityRank orders priorities; effectivePriority combines explicit priority with tag strategies.
  - Tag-derived priority can raise but never lower an explicit priority; max wins across tags.
  - compareByEffectivePriority sorts urgent-first and stable; priorityBadge labels the UI.
- **Acceptance:**
  - [ ] Tag strategies never lower an explicit priority.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-priority.test.ts` shipped.
- **Dependencies:** DISC-708.
- **Notes:** The never-lowers rule means tagging something into a low-priority project cannot hide an urgent task.

### DISC-710 Tasks repeat contract

- **What it does:** tests/tasks-repeat.test.ts (200 lines) pins the repeat engine: cycle math with month and year clamping, interval cadences, skip-date rolls, all three re-anchor modes, endDate cutoffs, projections, and the occurrence matcher (S3-07, with the header noting SP parity).
- **Repo placement:** `packages/core/tests/tasks-repeat.test.ts` over the repeat module (addCycle, createRepeatCfg, isOccurrenceOn, nextDueAfter).
- **Rules:**
  - Monthly and yearly cycles clamp to real month lengths.
  - All three re-anchor modes (from completion, from due, from scheduled) behave as pinned.
  - endDate cuts off future occurrences; nextDueAfter and isOccurrenceOn agree with projections.
- **Acceptance:**
  - [ ] Clamped month-end cycles match pinned dates.
  - [ ] No occurrence generates past endDate.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-repeat.test.ts` shipped.
- **Dependencies:** DISC-709.
- **Notes:** Month clamping is where naive repeat engines break (Jan 31 plus one month); the suite pins every edge.

### DISC-711 Tasks search contract

- **What it does:** tests/tasks-search.test.ts (127 lines) pins task search: ranking (prefix over substring over notes), diacritics and case folding, scope options, won't-do exclusion, determinism, and the empty-query rule (S3-14).
- **Repo placement:** `packages/core/tests/tasks-search.test.ts` over `src/tasks/search` (searchTasks, taskToSearchDoc, SearchDoc) with NOW pinned.
- **Rules:**
  - Ranking is prefix match, then substring, then notes.
  - Diacritics and case fold for matching.
  - Done and archived are scope options; won't-do tasks are excluded.
  - Empty queries return the pinned empty-query result; results are deterministic.
- **Acceptance:**
  - [ ] Folded queries match accented titles.
  - [ ] Repeated searches return identical ordering.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-search.test.ts` shipped.
- **Dependencies:** DISC-706.
- **Notes:** Determinism is pinned because a jittery result list is worse than a slightly worse ranking.

### DISC-712 Tasks short-syntax parser contract

- **What it does:** tests/tasks-short-syntax.test.ts (218 lines) pins the short-syntax parser exhaustively: estimate chains, date words, tags/projects, priorities, deadlines, repeats, quoting, warning surfaces, and the autocomplete token model (S3-09).
- **Repo placement:** `packages/core/tests/tasks-short-syntax.test.ts` over the parser (ESTIMATE_MAX_MS, parseEstimateMs, parseShortSyntax, resolveDateWord).
- **Rules:**
  - One parser handles estimates, date words, tags, projects, priorities, deadlines, and repeats in a single input line.
  - Quoting protects literal text from tokenization.
  - Ambiguities surface as warnings, never silent guesses; the autocomplete token model mirrors the parser.
- **Acceptance:**
  - [ ] Every pinned syntax line parses to its expected fields.
  - [ ] Ambiguous input produces its pinned warning.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-short-syntax.test.ts` shipped.
- **Dependencies:** DISC-705, DISC-710.
- **Notes:** The parser shares its estimate grammar with the estimates module (DISC-705), so quick-add and detail view can never disagree.
