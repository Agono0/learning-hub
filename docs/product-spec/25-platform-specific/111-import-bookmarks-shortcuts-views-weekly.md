# Import summary, project bookmarks, shortcut overrides, task views and weekly review

**Status:** reachable - `apps/web/src/lib/import-summary.ts` exists and the import graph reaches it; `apps/web/tests/import-summary.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{import-summary,project-bookmarks,shortcut-overrides,task-view-settings,weekly}.ts` (headers and schemas read this session).

### PLAT-971 Import summary contract

- **What it does:** lib/import-summary.ts turns an /api/import result into a plain-language headline and optional warning, using only the fields the API actually returns.
- **Repo placement:** `apps/web/src/lib/import-summary.ts`.
- **Rules:**
  - The summary consumes exactly three API fields: `imported`, `rejectedCards` (cards failing validation), and `skippedModels` (note types the importer does not support); nothing else is read.
  - The API does not report how many notes a skipped type held or why a card was rejected, so the summary never invents those numbers; absence of data is shown as absence.
  - Model names in the warning are capped at 5 names and 40 characters each; longer lists summarize as a count, longer names truncate.
  - Pluralization is deliberate ("1 card" vs "2 cards"); raw numeric interpolation without plural handling is a defect.
  - `warning` is null when everything in the file imported; the UI shows no warning chrome for a fully clean import.
  - The module is pure text assembly: no storage, no API call, no side effect.
- **Acceptance:**
  - [ ] A clean import (no rejects, no skips) produces a headline and a null warning.
  - [ ] A file with 8 skipped models names at most 5 and counts the rest.
  - [ ] No copy in the summary states a per-model note count or a rejection reason.
- **Baseline:** [x] Implemented: `apps/web/src/lib/import-summary.ts` shipped.
- **Dependencies:** DISC-381 (cards being imported).
- **Cross-references:** PLAT-1718 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The "never invent" rule is the header's own contract; any new API field must be added to the interface before the copy may mention it.

### PLAT-972 Project bookmarks store contract

- **What it does:** lib/project-bookmarks.ts keeps per-project bookmark rows (links, files, shell commands) device-local, in a shape that maps one-to-one onto a future synced table.
- **Repo placement:** `apps/web/src/lib/project-bookmarks.ts`.
- **Rules:**
  - One row per bookmark: a stable generated id (max 64 chars), the owning `projectId`, a `type` from file, url, or command, the `value` (href, path, or command line, max 2000 chars), and an optional `title` (max 200) defaulting to the value in the UI.
  - Storage is device-local JSON in localStorage, zod-validated on every read; a corrupted store reads as empty, never a crash.
  - The schema has no project-attachment table, so these rows do not sync; restoring them across devices needs a new migration, number assigned at implementation, whose columns this shape already matches.
  - The id is generated at add time and never re-derived from the value, so two identical commands on one project are two rows.
  - The store holds rows for every project under one key; per-project reads filter, they do not key the storage per project.
- **Acceptance:**
  - [ ] A bookmark round-trips with id, type, value, and title intact.
  - [ ] Corrupting the stored JSON leaves the UI functional with an empty list.
  - [ ] Adding the same command twice to one project yields two rows.
- **Baseline:** [x] Implemented: `apps/web/src/lib/project-bookmarks.ts` shipped, device-local.
- **Dependencies:** DISC-388; PLAT-969 (the shared device-local storage pattern).
- **Cross-references:** DISC-1202 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The 1:1 column mapping is deliberate so a future sync migration is a copy, not a reshape.

### PLAT-973 Shortcut overrides store contract

- **What it does:** lib/shortcut-overrides.ts persists the user's keyboard shortcut overrides device-local, because bindings are a per-device preference.
- **Repo placement:** `apps/web/src/lib/shortcut-overrides.ts`.
- **Rules:**
  - Overrides store under the localStorage key `lh:shortcut-overrides`; there is no `user_settings` column for them by design.
  - Every read validates against core's `shortcutOverridesSchema`; invalid or corrupted JSON returns an empty override set, never a crash.
  - Server-side rendering reads return the empty set (`window` undefined); hydration loads the real overrides.
  - Conflict detection is core's `detectConflicts`; the store only persists, it never adjudicates which binding wins.
  - Overrides layer over defaults: an empty set means the shipped defaults apply, so clearing storage is a full reset.
- **Acceptance:**
  - [ ] A saved override survives reload and applies over the default binding.
  - [ ] Corrupt storage resets to defaults without an error surface.
  - [ ] Two actions bound to one key surface through core's conflict detection in the settings UI.
- **Baseline:** [x] Implemented: `apps/web/src/lib/shortcut-overrides.ts` shipped.
- **Dependencies:** DISC-370 (core schema); PLAT-969.
- **Cross-references:** DISC-1209 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Device-local is the documented intent: keyboard layouts differ per machine, so syncing bindings would break the other device.

### PLAT-974 Task-view settings store contract

- **What it does:** lib/task-view-settings.ts keeps the per-view show/hide/sort/group presentation state device-local, while the shareable half of a view lives in the synced `task_views` table.
- **Repo placement:** `apps/web/src/lib/task-view-settings.ts`.
- **Rules:**
  - The split is deliberate: `task_views` rows sync name, kind, filter, sort, and group; this store keeps only row presentation toggles (estimate, priority, deadline, tags, project columns) on the device.
  - Column visibility defaults: estimate, priority, deadline, and tags show; project hides.
  - `sortBy` is one of manual, due, deadline, priority, estimate, title, with `manual` meaning the stored order ordinal; `groupBy` is one of none, project, tag, priority, due.
  - Settings key per view, with `default` for the un-saved list; a view without stored settings reads the schema defaults.
  - Zod-validated at every read: a corrupted record degrades to defaults, never a crash.
- **Acceptance:**
  - [ ] Hiding the project column on one view does not affect another view.
  - [ ] A corrupted settings record shows the default columns without an error.
  - [ ] `manual` sort renders tasks in stored ordinal order.
- **Baseline:** [x] Implemented: `apps/web/src/lib/task-view-settings.ts` shipped.
- **Dependencies:** DISC-385; PLAT-969.
- **Cross-references:** DISC-1214 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Presentation is personal and per-screen; the shareable definition of "the view" is what syncs.

### PLAT-975 Weekly review server query layer

- **What it does:** lib/weekly.ts is the server-side query layer for the weekly review report: it gathers raw rows straight from the drizzle schema and hands them to core's pure `computeWeeklyReportMetrics`.
- **Repo placement:** `apps/web/src/lib/weekly.ts`.
- **Rules:**
  - The module is server-only: it imports the native SQLite client, so it must never be imported from client code; client callers go through the API.
  - Raw inputs are revlog, xp_events, focus_sessions, cards, and streaks; the week window bounds rows with `gte`/`lt` on the day boundary.
  - All metric computation happens in core's pure function; the query layer only fetches and shapes `WeeklyReportRaw`.
  - Card display labels come from core's `clozeSegments` over `CardContent`, so a card reads as one line whatever its format.
  - Day alignment uses core's `dayKey` and a 86,400,000 ms day; no per-module timezone math.
- **Acceptance:**
  - [ ] The report for a week uses only rows inside the window, verified at the boundaries.
  - [ ] Metrics equal core's function output for the same raw rows.
  - [ ] Importing the module from a client component fails the server-only boundary.
- **Baseline:** [x] Implemented: `apps/web/src/lib/weekly.ts` shipped.
- **Dependencies:** DISC-360, DISC-379, DISC-393, DISC-395; DISC-369.
- **Notes:** Keeping compute pure in core is what lets the weekly report be tested without a database.
