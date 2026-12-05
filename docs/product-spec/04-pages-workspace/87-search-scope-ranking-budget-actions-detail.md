# 04.87 State and error detail for search scope, ranking and sorting, large workspace budgets and result actions

**Status:** reachable - `packages/db/src/repos/search.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-204, PGS-205, PGS-206 and PGS-207. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-08-search.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-204 to 207 give the main rules; scope switch, collation, lag line, timeout and bulk partial states are not written out.

### PGS-1010 [ ] Scope control and access

- **Parent / sub-features:** deepens PGS-204. Children .1 rules, .2 states, .3 errors.
- **What it does:** The scope control offers this workspace and all workspaces and the scope shows in the search field, per PGS-204 rule 1.
- **Rules and edge cases:**
  1. The scope control offers this workspace and all workspaces and the scope shows in the search field, per PGS-204 rule 1.
  2. A workspace the viewer cannot read is not searched and not counted, per rule 3.
  3. Cross workspace search has a lower cap than a single workspace and states both numbers when capping, per rule 7.
  4. Losing access during a session drops that workspace on the next query and says so once.
  5. The all scope lists the workspaces searched.
  6. A scope request with no readable workspace returns a scope denied state.
  7. The scope has a text label and not an icon alone.
  8. The server enforces the scope list.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/scope.ts` (new).
- **Dependencies:** PGS-204
- **Acceptance:**
  - [ ] Scope visible.
  - [ ] Unreadable not counted.
  - [ ] Both caps stated.
- **Test plan:** scope tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1011 [ ] Rows, filters and saved scope

- **Parent / sub-features:** deepens PGS-204. Children .1 rules, .2 states, .3 errors.
- **What it does:** A cross workspace row shows the workspace name so same titled pages differ, per PGS-204 rule 2.
- **Rules and edge cases:**
  1. A cross workspace row shows the workspace name so same titled pages differ, per PGS-204 rule 2.
  2. Filters apply across workspaces only for tags and properties in the current workspace and elsewhere only tags are offered with a note, per rule 4.
  3. The scope choice is per device and resets to this workspace on a new device, per rule 5.
  4. A saved search stores its scope and opening it elsewhere offers a switch, per rule 6.
  5. The workspace label is in the accessible name.
  6. A saved search whose workspace was left shows a scope missing state.
  7. A label for a very long workspace name is cut with a tooltip.
  8. Switching scope keeps the query.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/scope-rows.ts` (new).
- **Dependencies:** PGS-204
- **Acceptance:**
  - [ ] Workspace label on rows.
  - [ ] Resets on new device.
  - [ ] Saved scope switch offered.
- **Test plan:** scope row tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1012 [ ] Default order and explanation

- **Parent / sub-features:** deepens PGS-205. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default order is exact title, title prefix, alias, body then recency in each band and the page documents it in one line, per PGS-205 rule 1.
- **Rules and edge cases:**
  1. The default order is exact title, title prefix, alias, body then recency in each band and the page documents it in one line, per PGS-205 rule 1.
  2. An explanation lists up to three signals and never a number, per rule 2.
  3. A property only match says so and the snippet shows the property value, per rule 6.
  4. A trashed or archived page never ranks above an equal live page, per rule 7.
  5. A band with no matches is skipped without a header.
  6. The explanation text is localized.
  7. The order line is a visible element.
  8. An explanation never names another user.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/order.ts` (new).
- **Dependencies:** PGS-205
- **Acceptance:**
  - [ ] Band order documented.
  - [ ] No numeric score.
  - [ ] Live above trashed.
- **Test plan:** order tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1013 [ ] Explicit sorts

- **Parent / sub-features:** deepens PGS-205. Children .1 rules, .2 states, .3 errors.
- **What it does:** Sorts are relevance, last modified, created and title and each states its tie breaker, per PGS-205 rule 3.
- **Rules and edge cases:**
  1. Sorts are relevance, last modified, created and title and each states its tie breaker, per PGS-205 rule 3.
  2. A title sort uses the interface collation so Arabic sorts by letters and Latin ignores case, per rule 4.
  3. An explicit sort lives in the URL and survives a filter change, per rule 5.
  4. A tie breaker is the page id when all else is equal.
  5. A sort on a missing date puts the page last.
  6. The active sort and direction are text in the control.
  7. A sort change keeps the scroll at top.
  8. Collation follows the interface language, not the page language.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/sort.ts` (new).
- **Dependencies:** PGS-205
- **Acceptance:**
  - [ ] Arabic by letters.
  - [ ] Sort kept on filter.
  - [ ] Tie breaker stated.
- **Test plan:** sort tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1014 [ ] Budget, slow and stale states

- **Parent / sub-features:** deepens PGS-206. Children .1 rules, .2 states, .3 errors.
- **What it does:** The target is 120 ms on 50,000 pages as a proposal and the result carries the measured time, per PGS-206 rule 1.
- **Rules and edge cases:**
  1. The target is 120 ms on 50,000 pages as a proposal and the result carries the measured time, per PGS-206 rule 1.
  2. A query over 1 second shows a slow state with cancel and a cancel keeps previous results with their query text, per rule 2.
  3. An index behind by over 30 seconds shows a may be out of date line with the lag that clears itself, per rule 3.
  4. Indexing progress shows pending pages in settings, per rule 7.
  5. The measured time is not shown to users unless a debug setting is on.
  6. A cancel is one request abort.
  7. The lag line has text and a timestamp.
  8. Pending count updates every 10 seconds as a proposal.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/budget.ts` (new).
- **Dependencies:** PGS-206
- **Acceptance:**
  - [ ] Measured time returned.
  - [ ] Cancel keeps previous.
  - [ ] Lag line clears.
- **Test plan:** budget tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1015 [ ] Degraded mode and timeouts

- **Parent / sub-features:** deepens PGS-206. Children .1 rules, .2 states, .3 errors.
- **What it does:** Degraded mode falls back to the LIKE path and labels results a basic search and hides the explanation, per PGS-206 rule 4.
- **Rules and edge cases:**
  1. Degraded mode falls back to the LIKE path and labels results a basic search and hides the explanation, per PGS-206 rule 4.
  2. The fallback is limited to the current workspace and 50 results and states both, per rule 5.
  3. A statement timeout returns the first page with a partial marker and never an error when a result exists, per rule 6.
  4. A timeout with no result shows the error state with retry.
  5. The partial marker offers narrowing filters.
  6. Leaving degraded mode restores ranking on the next query.
  7. The basic label is text.
  8. A fallback never searches other workspaces.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** PGS-206
- **Acceptance:**
  - [ ] Basic search label.
  - [ ] Partial not error.
  - [ ] Limits stated.
- **Test plan:** degraded tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1016 [ ] Row actions and selection

- **Parent / sub-features:** deepens PGS-207. Children .1 rules, .2 states, .3 errors.
- **What it does:** Row actions are open, open in split, copy link, copy title, add tag, move and trash and each states its shortcut, per PGS-207 rule 1.
- **Rules and edge cases:**
  1. Row actions are open, open in split, copy link, copy title, add tag, move and trash and each states its shortcut, per PGS-207 rule 1.
  2. Multi select uses a checkbox per row and Shift click for a range and the count is announced, per rule 2.
  3. Copy link copies the id URL, per rule 8.
  4. A checkbox has the row title in its name.
  5. Select all selects the loaded rows and says how many.
  6. A selection survives a filter change only for rows still shown.
  7. A move action asks for the destination and shows its path.
  8. Actions disabled for a row state why.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/row-actions.ts` (new).
- **Dependencies:** PGS-207
- **Acceptance:**
  - [ ] Id URL copied.
  - [ ] Range select.
  - [ ] Count announced.
- **Test plan:** row action tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1017 [ ] Bulk actions and results

- **Parent / sub-features:** deepens PGS-207. Children .1 rules, .2 states, .3 errors.
- **What it does:** Bulk actions are add tag, remove tag, move and trash and each shows count and sample titles before running, per PGS-207 rule 3.
- **Rules and edge cases:**
  1. Bulk actions are add tag, remove tag, move and trash and each shows count and sample titles before running, per PGS-207 rule 3.
  2. A bulk action is limited to 100 rows and refuses more with the count, per rule 4.
  3. A locked page is skipped and reported by title, per rule 5.
  4. A bulk trash is reversible in the retention window and the confirmation says where pages go, per rule 6.
  5. A result line gives applied, skipped and failed counts and failed rows stay selected, per rule 7.
  6. A bulk action is cancelable between rows.
  7. A cancelled bulk keeps applied rows applied and says so.
  8. The result line is announced.
- **Data:** none new.
- **API and events:** bulk endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/bulk.ts` (new).
- **Dependencies:** PGS-207
- **Acceptance:**
  - [ ] Limit 100.
  - [ ] Locked skipped by title.
  - [ ] Failed rows selected.
- **Test plan:** bulk tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
