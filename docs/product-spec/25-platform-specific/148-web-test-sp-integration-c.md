# Web test contracts: SP task detail, tasks page, windowed list, worklog

Grounded in `apps/web/tests/{sp-task-detail-integration,sp-tasks-page-integration,sp-windowed-list-integration,sp-worklog-integration}.test.ts` (read this session).

### PLAT-1155 SP task detail integration suite contract

- **What it does:** tests/sp-task-detail-integration.test.ts (123 lines) pins the TaskDetail panel (S3-21): SSR-safe skeleton render, the draft field mapping, the Save PATCH body, and the reminder payload shapes.
- **Repo placement:** `apps/web/tests/sp-task-detail-integration.test.ts` over `src/components/tasks/TaskDetail` (`TaskDetail`, `TaskDetailTask`).
- **Rules:**
  - The panel composes Sheet plus react-query; with a never-resolving fetch, renderToString produces the skeleton shell without clock or storage reads.
  - The draft mapping converts milliseconds to minutes and back exactly.
  - The Save button assembles the PATCH body the S3-16 tasks handler accepts.
  - Reminder payloads pin both shapes the S3-19 route refines: `at_time` (ISO timestamp plus exactAlarm) and `relative` (negative minutes offset).
- **Acceptance:**
  - [ ] The ms/minutes roundtrip is lossless on pinned values.
  - [ ] Both reminder payload shapes match the route grammar.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-task-detail-integration.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-987.
- **Notes:** The negative-minutes relative offset is the shape the scheduler window consumes; the suite pins it literally.

### PLAT-1156 SP tasks page integration suite contract

- **What it does:** tests/sp-tasks-page-integration.test.ts (163 lines) pins the Tasks (Today/Inbox) page (S3-20): SSR-safe shell, short-syntax capture parsing into the POST body, drag reorder and bulk-op contracts, and row indicator math.
- **Repo placement:** `apps/web/tests/sp-tasks-page-integration.test.ts` over `app/tasks/page`, `src/components/tasks/{AddTaskBar,TaskRow}`, and `@learning-hub/core` (`moveTo`, `parseShortSyntax`, `suggestAt`, `TaskItem`).
- **Rules:**
  - renderToString produces the loading shell without clock or storage at render time; `today` arrives in an effect, exactly like /boards.
  - A short-syntax capture line parses through `parseShortSyntax` into the exact body POST /api/tasks accepts after tag, project, and repeat resolution.
  - Drag reorder through `moveTo` matches the POST /api/tasks/order contract; the multi-select bar's ops match POST /api/tasks/bulk.
  - Row indicators pin overdue and past-deadline flags plus estimate-versus-tracked text against the S3-63 and S3-45 semantics.
  - `suggestAt` pins the suggestion glue used by the capture bar.
- **Acceptance:**
  - [ ] Capture, reorder, and bulk bodies typecheck against their handler contracts.
  - [ ] Indicator flags and text match the pinned semantics.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-tasks-page-integration.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-1155.
- **Notes:** This is the highest-traffic SP page; its glue contracts (capture, order, bulk) are the ones other pages reuse.

### PLAT-1157 SP windowed list integration suite contract

- **What it does:** tests/sp-windowed-list-integration.test.ts (120 lines) pins the windowed task list (S3-99): O(1) window math under scroll and clamps, and render behavior where only the viewport slice plus overscan hits the DOM on a 1200-item list.
- **Repo placement:** `apps/web/tests/sp-windowed-list-integration.test.ts` over `src/lib/use-windowed-list` (`windowRange`) and `src/components/tasks/WindowedTaskList`.
- **Rules:**
  - `windowRange` opens with the top slice plus overscan at row height 72.
  - Window start, end, offset, and total update under scroll and clamp at both list ends.
  - On a 1200-item list only the viewport slice plus overscan renders to the DOM; the spacer carries the full virtual height.
  - The generic component's type parameter is pinned at instantiation for render tests (createElement does not flow generics).
- **Acceptance:**
  - [ ] Window math holds at scroll extremes.
  - [ ] Rendered row count stays bounded on the 1200-item fixture.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-windowed-list-integration.test.ts` shipped.
- **Dependencies:** PLAT-1156.
- **Notes:** Windowing is what keeps long task lists usable on low-end devices; the spacer-height rule is the part that breaks scroll position when it regresses.

### PLAT-1158 SP worklog integration suite contract

- **What it does:** tests/sp-worklog-integration.test.ts (122 lines) pins the Worklog page (S3-28): SSR-safe pending shell, the calm duration formatter, and glue over the worklog rollup and time-session handler shapes including the delete path.
- **Repo placement:** `apps/web/tests/sp-worklog-integration.test.ts` over `app/worklog/page` (default export, `formatMs`, `SessionLog`, `WorklogRollup`).
- **Rules:**
  - Ranges and data are client-only (effect-set), so renderToString produces the pending shell matching hydration with no clock or storage reads.
  - `formatMs` renders calm durations: minutes under an hour, else the hours-and-minutes form (1h 24m).
  - A GET /api/tasks-worklog rollup and a GET /api/tasks-time session list render into per-day bars, per-task totals, and correction rows.
  - The delete contract is the plain /api/tasks-time/[id] path the handler already serves.
- **Acceptance:**
  - [ ] formatMs renders both duration forms on pinned values.
  - [ ] Rollup and session shapes render into their rows without massaging.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-worklog-integration.test.ts` shipped.
- **Dependencies:** PLAT-1148, PLAT-987.
- **Notes:** Calm duration text is a copy policy: no seconds, no decimals, nothing that makes tracked time feel like a stopwatch.
