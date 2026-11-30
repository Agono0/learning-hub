# Web test contracts: SP projects, schedule, counters, tags pages and bookmark store

Grounded in `apps/web/tests/{sp-project-bookmarks,sp-projects-page-integration,sp-schedule-page-integration,sp-simple-counters,sp-tags-page-integration}.test.ts` (read this session).

### PLAT-1150 SP project bookmarks suite contract

- **What it does:** tests/sp-project-bookmarks.test.ts (80 lines) pins the device-local project bookmark store (S3-74): per-project roundtrips, isolation between projects, removal, and corrupted-storage degradation.
- **Repo placement:** `apps/web/tests/sp-project-bookmarks.test.ts` over `src/lib/project-bookmarks` (`addBookmark`, `loadBookmarks`, `removeBookmark`) with a stubbed window.localStorage.
- **Rules:**
  - Bookmarks roundtrip per project, oldest first.
  - Storage is isolated between projects: one project's bookmarks never leak into another's read.
  - `removeBookmark` deletes exactly the targeted bookmark.
  - Corrupted storage reads as empty and never crashes.
  - All state is device-local; nothing in the store touches the server or sync (PLAT-1030 bounded-fetch doctrine does not apply to localStorage).
- **Acceptance:**
  - [ ] Roundtrip order and per-project isolation hold on stubbed storage.
  - [ ] Corrupted JSON yields an empty list, not an exception.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-project-bookmarks.test.ts` shipped.
- **Dependencies:** PLAT-1145.
- **Notes:** Same degradation posture as the board-views store (PLAT-1145): local stores fail open to empty.

### PLAT-1151 SP projects page integration suite contract

- **What it does:** tests/sp-projects-page-integration.test.ts (127 lines) pins the Projects pages (S3-22): SSR-safe list and detail renders plus glue over real handler shapes for ordering, per-project today-time, and archive/duplicate payloads.
- **Repo placement:** `apps/web/tests/sp-projects-page-integration.test.ts` over `app/tasks/projects/page` (`TasksResponse`) and `@learning-hub/core` (`taskItemSchema`, `workContextTotals`).
- **Rules:**
  - The list renders SSR-safe with pending queries: skeleton, no clock or storage reads at render; the detail route renders via useParams.
  - Core `activeProjects` backlog-last ordering matches the page's sort.
  - `workContextTotals` per-project totals feed the today-time badge.
  - Archive and duplicate payloads match the S3-17 project routes.
  - Task rows parse through `taskItemSchema` before any glue consumes them.
- **Acceptance:**
  - [ ] Ordering glue and page sort agree on the same project list.
  - [ ] Payloads typecheck against the routes they target.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-projects-page-integration.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-987.
- **Notes:** Part of the repo's renderToString sweep over SP pages; the detail route exercises useParams under SSR, the case most pages break on.

### PLAT-1152 SP schedule page integration suite contract

- **What it does:** tests/sp-schedule-page-integration.test.ts (76 lines) pins the Schedule page (S3-26): SSR-safe shell, blockShare sizing math, day labels, and the schedule PATCH payload contract shared with the planner board.
- **Repo placement:** `apps/web/tests/sp-schedule-page-integration.test.ts` over `app/schedule/page` (`blockShare`, `dayLabel`, default-export page).
- **Rules:**
  - SSR render with pending queries shows the Schedule and Unscheduled sections with the skeleton (animate-pulse), no clock or storage reads at render.
  - `blockShare` sizes each block by estimate share of the day total: 1h of a 3h day is 33, 2h is 67.
  - Estimate-less and zero-estimate blocks floor at 14 percent; a block exceeding the day total clamps at 100; an open day with no total also floors at 14.
  - `dayLabel` formats as weekday plus day/month (2026-03-09 yields Mon 09/03).
  - Scheduling PATCHes due date-only with dueWithTime false, the same contract the planner board uses (PLAT-1149).
- **Acceptance:**
  - [ ] The blockShare table holds at each pinned boundary including floor and clamp.
  - [ ] The PATCH body matches the planner's drag contract.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-schedule-page-integration.test.ts` shipped.
- **Dependencies:** PLAT-1149, PLAT-1146.
- **Notes:** The 14 percent floor keeps estimate-less blocks clickable; importing the page also typechecks the tray/timeline JSX against the schedule route's response shape.

### PLAT-1153 SP simple counters suite contract

- **What it does:** tests/sp-simple-counters.test.ts (90 lines) pins the SimpleCounters section (S3-31): SSR-safe render, the increment POST body, the archive payload, and streak math over real handler response shapes.
- **Repo placement:** `apps/web/tests/sp-simple-counters.test.ts` over `src/components/tasks/SimpleCounters` and `@learning-hub/core` (`counterStreak`).
- **Rules:**
  - SSR render with pending queries shows the skeleton; `today` rides an effect in the mounting page, so no clock reads happen at render.
  - The increment/tap POST body matches the batch-D counters route shape.
  - The archive payload matches the counter archive route.
  - `counterStreak` computes streaks from the logs that GET /api/tasks-counters/[id] returns (the S3-90 streak math).
- **Acceptance:**
  - [ ] Streak math agrees with the handler's log shape.
  - [ ] SSR renders the skeleton with a null today.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-simple-counters.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-987.
- **Notes:** Counters are the low-friction tracking surface; the suite pins the tap path because that is the interaction that must stay one gesture.

### PLAT-1154 SP tags page integration suite contract

- **What it does:** tests/sp-tags-page-integration.test.ts (83 lines) pins the Tags pages (S3-23): SSR-safe list render plus glue for OR/AND tag filtering, per-tag today time, and the write payloads.
- **Repo placement:** `apps/web/tests/sp-tags-page-integration.test.ts` over `app/tasks/tags/page` and `@learning-hub/core` (`filterTasksByTags`, `workContextTotals`, `TagFilterMode`).
- **Rules:**
  - The list renders SSR-safe with pending queries (skeleton).
  - `filterTasksByTags` OR and AND semantics drive the filtered list exactly as the core function defines them.
  - Per-tag today time comes from `workContextTotals` (the S3-43 totals).
  - Create sends a normalized name plus color; delete unlinks; both payloads match the S3-17 tag routes.
- **Acceptance:**
  - [ ] OR and AND filter modes produce the core function's exact result sets.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-tags-page-integration.test.ts` shipped.
- **Dependencies:** PLAT-1151, PLAT-987.
- **Notes:** Filter semantics live in core so page, palette, and board can never drift apart on what AND means.
