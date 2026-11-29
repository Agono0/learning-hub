# 04.84 State and error detail for recent searches, palette scope, performance and accessibility

Per state and per error detail that deepens PGS-065, PGS-071, PGS-072 and PGS-073. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap7-pkm-accessibility-offline-performance.md`. Claim level only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-065, 071, 072 and 073 give the main rules; storage failure, scope refusal, cache and focus states are not written out.

### PGS-980 [ ] What is stored

- **Parent / sub-features:** deepens PGS-065. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only executed searches are stored and typing without choosing a result stores nothing, per PGS-065 rule 1.
- **Rules and edge cases:**
  1. Only executed searches are stored and typing without choosing a result stores nothing, per PGS-065 rule 1.
  2. A query under two characters is never stored, per rule 2.
  3. A query that is only a mode prefix is never stored and a stored query shows exactly as typed, per rule 7.
  4. Duplicates match case insensitively and move to the front, per rule 3.
  5. Leading and trailing spaces are trimmed before the length check.
  6. A query over 200 characters is stored cut at 200 as a proposal.
  7. A stored query never includes the selected result.
  8. A mode switch does not store the previous query.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/recent-searches.ts` (existing).
- **Dependencies:** PGS-065
- **Acceptance:**
  - [ ] Executed only.
  - [ ] Two character minimum.
  - [ ] Duplicate moves front.
- **Test plan:** recent tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-981 [ ] Cap, device scope and storage failure

- **Parent / sub-features:** deepens PGS-065. Children .1 rules, .2 states, .3 errors.
- **What it does:** The list is capped at five and the oldest drops and clear removes all entries for the device, per PGS-065 rule 4.
- **Rules and edge cases:**
  1. The list is capped at five and the oldest drops and clear removes all entries for the device, per PGS-065 rule 4.
  2. Recents are device local and never sync, per rule 5.
  3. A storage failure from private mode or quota gives an empty list and never throws into the palette, per rule 6.
  4. Clear asks no confirmation and is announced.
  5. A corrupted stored value is discarded and replaced by an empty list.
  6. Sign out clears recents for the device.
  7. Two tabs share one list and the last write wins.
  8. A failed write is retried once on the next search.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/recent-store.ts` (existing).
- **Dependencies:** PGS-065
- **Acceptance:**
  - [ ] Cap five.
  - [ ] Never throws.
  - [ ] Cleared on sign out.
- **Test plan:** store tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-982 [ ] Workspace id and isolation

- **Parent / sub-features:** deepens PGS-071. Children .1 rules, .2 states, .3 errors.
- **What it does:** The workspace id is sent with every search and enforced server side, per PGS-071 rule 1.
- **Rules and edge cases:**
  1. The workspace id is sent with every search and enforced server side, per PGS-071 rule 1.
  2. A request without a workspace id is refused and not defaulted, per rule 7.
  3. An admin viewing a workspace they do not own sees the same scope rules, per rule 6.
  4. A refused request shows a scope error and no results.
  5. An id for a workspace the user is not in returns the same refusal as a missing one.
  6. The refusal is logged without the query text.
  7. The server never infers a workspace from the last used one.
  8. A bulk request carries one workspace id.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/server/handlers/search/scope.ts` (new).
- **Dependencies:** PGS-071
- **Acceptance:**
  - [ ] Server enforced.
  - [ ] Missing id refused.
  - [ ] Admin gets no wider view.
- **Test plan:** scope tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-983 [ ] Shared pages and switching

- **Parent / sub-features:** deepens PGS-071. Children .1 rules, .2 states, .3 errors.
- **What it does:** A shared page from another workspace appears only when on the active shared list with a shared chip, per PGS-071 rule 2.
- **Rules and edge cases:**
  1. A shared page from another workspace appears only when on the active shared list with a shared chip, per PGS-071 rule 2.
  2. Switching workspace clears the query and recents view, per rule 3.
  3. The footer shows the workspace name only with two or more workspaces, per rule 4.
  4. Jump and search modes honor the scope and a saved search from another workspace is not listed, per rule 5.
  5. A switch during a pending request drops the response.
  6. The shared chip has a text label.
  7. A page unshared during the session disappears on the next query.
  8. A switch announces the new workspace name.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/scope-switch.ts` (new).
- **Dependencies:** PGS-071
- **Acceptance:**
  - [ ] Shared chip shown.
  - [ ] Query cleared on switch.
  - [ ] Other workspace saved search hidden.
- **Test plan:** switch tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-984 [ ] Open time and row limits

- **Parent / sub-features:** deepens PGS-072. Children .1 rules, .2 states, .3 errors.
- **What it does:** Opening renders the shell in under 50 ms before any request, per PGS-072 rule 1.
- **Rules and edge cases:**
  1. Opening renders the shell in under 50 ms before any request, per PGS-072 rule 1.
  2. The list renders at most 50 rows with show more per group, per rule 2.
  3. The palette code loads with the app shell and not on first open, per rule 4.
  4. Icons come from a small static map, per rule 3.
  5. Show more adds 50 rows and keeps the selection.
  6. A group with 1,000 matches states the total.
  7. The shell opens with the last mode.
  8. A slow device shows the shell first and results after.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/open-perf.ts` (new).
- **Dependencies:** PGS-072
- **Acceptance:**
  - [ ] Under 50 ms shell.
  - [ ] 50 row cap.
  - [ ] Loaded with shell.
- **Test plan:** open perf tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-985 [ ] Cache and typing

- **Parent / sub-features:** deepens PGS-072. Children .1 rules, .2 states, .3 errors.
- **What it does:** A query repeated within five seconds reuses the cached response, per PGS-072 rule 5.
- **Rules and edge cases:**
  1. A query repeated within five seconds reuses the cached response, per PGS-072 rule 5.
  2. The session cache holds 50 queries and drops the oldest, per rule 6.
  3. Typing is never blocked by a pending request and old results stay dimmed until new ones arrive, per rule 7.
  4. A cached response is dropped after any page create, rename or delete.
  5. The cache key includes workspace and mode.
  6. A failed response is not cached.
  7. Dimmed results are not selectable by Enter.
  8. The cache is cleared on workspace switch.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/query-cache.ts` (new).
- **Dependencies:** PGS-072
- **Acceptance:**
  - [ ] Five second reuse.
  - [ ] Cap 50.
  - [ ] Typing never blocked.
- **Test plan:** cache tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-986 [ ] Roles and selection semantics

- **Parent / sub-features:** deepens PGS-073. Children .1 rules, .2 states, .3 errors.
- **What it does:** The overlay is a dialog with aria-modal and a name from the mode label and the input is a combobox with aria-expanded and aria-controls, per PGS-073 rule 1.
- **Rules and edge cases:**
  1. The overlay is a dialog with aria-modal and a name from the mode label and the input is a combobox with aria-expanded and aria-controls, per PGS-073 rule 1.
  2. Exactly one option has aria-selected and the active descendant points to it, per rule 2.
  3. Group headers are presentational and the group name is in each option name, per rule 3.
  4. The listbox has an accessible name.
  5. Focus returns to the opener on close.
  6. aria-expanded is false when the list is empty.
  7. An option count change is announced politely.
  8. The selection highlight meets 4.5 to 1 in both themes, per rule 4.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/a11y-roles.ts` (new).
- **Dependencies:** PGS-073
- **Acceptance:**
  - [ ] One selected.
  - [ ] Group in name.
  - [ ] Focus returns.
- **Test plan:** role tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-987 [ ] Direction and motion

- **Parent / sub-features:** deepens PGS-073. Children .1 rules, .2 states, .3 errors.
- **What it does:** In RTL the overlay mirrors, the icon sits at the reading start and shortcut chips at the reading end, per PGS-073 rule 5.
- **Rules and edge cases:**
  1. In RTL the overlay mirrors, the icon sits at the reading start and shortcut chips at the reading end, per PGS-073 rule 5.
  2. The input declares direction from the first strong character and a mixed query does not reorder, per rule 6.
  3. Reduced motion removes the scale animation and keeps a fade of at most 100 ms, per rule 7.
  4. An empty input uses the interface direction.
  5. Shortcut chips keep Latin key names.
  6. Arabic result titles keep their direction inside rows.
  7. The caret position is preserved on a direction change.
  8. Highlighted matches survive mirroring.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/rtl-motion.ts` (new).
- **Dependencies:** PGS-073
- **Acceptance:**
  - [ ] First strong direction.
  - [ ] Chips at reading end.
  - [ ] Fade 100 ms.
- **Test plan:** direction tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `apps/web/src/lib/recent-searches.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
