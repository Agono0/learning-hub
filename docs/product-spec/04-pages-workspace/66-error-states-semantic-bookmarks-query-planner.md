# 04.66 Error and state detail for semantic search, bookmarks, query input and the AI planner

Per state and per error detail that deepens PGS-042, PGS-051, PGS-061 and PGS-070. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-042, 051, 061 and 070 give the main rules; failure, limit and empty states are not written out.

### PGS-800 [ ] Semantic toggle states

- **Parent / sub-features:** deepens PGS-042. Children .1 rules, .2 states, .3 errors.
- **What it does:** The toggle is per device and off by default, per PGS-042 rule 7.
- **Rules and edge cases:**
  1. The toggle is per device and off by default, per PGS-042 rule 7.
  2. Turning it off removes its influence at once and lexical order is unchanged, per rule 3.
  3. A semantic hit with no lexical overlap is labeled similar meaning and sorts after lexical hits of the same kind, per rule 4.
  4. An embedding failure degrades to lexical with a one line notice and never blocks, per rule 6.
  5. The local model works offline; a remote provider needs the disclosure first, per rule 1.
  6. While the local model loads the toggle shows a progress state.
  7. A missing model offers download and keeps lexical search working.
  8. The toggle label states that hits are guesses.
- **Data:** none new.
- **API and events:** `POST /api/search/semantic`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/SemanticToggle.tsx` (new).
- **Dependencies:** PGS-042
- **Acceptance:**
  - [ ] Off restores lexical order.
  - [ ] Failure never blocks.
  - [ ] Label shown.
- **Test plan:** toggle tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-801 [ ] Semantic index and explanation

- **Parent / sub-features:** deepens PGS-042. Children .1 rules, .2 states, .3 errors.
- **What it does:** The index covers blocks and a block hit carries its anchor, per PGS-042 rule 5.
- **Rules and edge cases:**
  1. The index covers blocks and a block hit carries its anchor, per PGS-042 rule 5.
  2. The why popover shows matched terms or the similarity score, never one blurred number, per rule 2.
  3. The model name is stored so a model change invalidates old vectors.
  4. A re-embed after a model change runs in the background with a progress count.
  5. Until re-embed ends, old vectors are not mixed with new ones.
  6. A deleted block removes its vector at once.
  7. Private pages are indexed only on the owner device.
  8. Vector storage is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** same endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/embeddings.ts` (extend).
- **Dependencies:** PGS-042
- **Acceptance:**
  - [ ] Model change invalidates.
  - [ ] Deleted block removes vector.
  - [ ] Anchor on block hits.
- **Test plan:** index tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-802 [ ] Bookmark target states

- **Parent / sub-features:** deepens PGS-051. Children .1 rules, .2 states, .3 errors.
- **What it does:** A bookmark stores a ref and never a path, per PGS-051 rule 1.
- **Rules and edge cases:**
  1. A bookmark stores a ref and never a path, per PGS-051 rule 1.
  2. A bookmark to a deleted target shows as broken with a remove action and stays until removed, per rule 2.
  3. A block bookmark whose page is trashed is broken until restore, then works again, per rule 6.
  4. A bookmark to a block survives a block move.
  5. The page header, block menu and palette write the same row, per rule 7.
  6. Bookmarking twice the same target keeps one row and says so.
  7. A bookmark to a page the viewer lost access to shows locked.
  8. Up to 500 bookmarks per user; the 501st is refused.
- **Data:** none new.
- **API and events:** `POST /api/bookmarks`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/bookmarks/resolve.ts` (new).
- **Dependencies:** PGS-051
- **Acceptance:**
  - [ ] Broken stays until removed.
  - [ ] Duplicate keeps one row.
  - [ ] 501st refused.
- **Test plan:** bookmark tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-803 [ ] Bookmark groups and external links

- **Parent / sub-features:** deepens PGS-051. Children .1 rules, .2 states, .3 errors.
- **What it does:** Dragging reorders within and across groups with fractional keys that sync, per PGS-051 rule 3.
- **Rules and edge cases:**
  1. Dragging reorders within and across groups with fractional keys that sync, per PGS-051 rule 3.
  2. Group names are unique per user, per rule 5.
  3. Deleting a group asks whether to keep bookmarks at top level.
  4. An external URL bookmark stores the URL and a title snapshot, per rule 4.
  5. The first click per session asks for confirmation before opening in a new tab.
  6. Only http and https URLs are accepted.
  7. A group holds up to 100 bookmarks.
  8. A failed reorder write restores the old order.
- **Data:** none new.
- **API and events:** `PATCH /api/bookmarks/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/BookmarkGroups.tsx` (new).
- **Dependencies:** PGS-051
- **Acceptance:**
  - [ ] Unique group names.
  - [ ] Non-http refused.
  - [ ] Failed reorder restores.
- **Test plan:** group tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-804 [ ] Query input rules

- **Parent / sub-features:** deepens PGS-061. Children .1 rules, .2 states, .3 errors.
- **What it does:** The debounce is 180 ms and a query under two characters after trimming shows no search and no spinner, per PGS-061 rule 1.
- **Rules and edge cases:**
  1. The debounce is 180 ms and a query under two characters after trimming shows no search and no spinner, per PGS-061 rule 1.
  2. A request in flight is cancelled when the query changes so the latest wins, per rule 2.
  3. Whitespace is trimmed for the request but kept in the input, per rule 3.
  4. IME composition does not fire a search until composition ends, per rule 7.
  5. The caret stays at the end when seeded programmatically, per rule 6.
  6. Clearing the input cancels the request and clears results.
  7. Only one request per input is in flight.
  8. An aborted request is never shown as an error.
- **Data:** none new.
- **API and events:** `GET /api/search?q=`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/use-search-input.ts` (new).
- **Dependencies:** PGS-061
- **Acceptance:**
  - [ ] Latest wins.
  - [ ] IME safe.
  - [ ] Abort never an error.
- **Test plan:** input tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-805 [ ] Long query handling

- **Parent / sub-features:** deepens PGS-061. Children .1 rules, .2 states, .3 errors.
- **What it does:** A query over 200 characters is truncated for the request with a counter, per PGS-061 rule 4.
- **Rules and edge cases:**
  1. A query over 200 characters is truncated for the request with a counter, per PGS-061 rule 4.
  2. A long paste shows the truncated query and a hint pointing to the search page, per rule 5.
  3. The server rejects over 200 characters with a clear error.
  4. The counter turns to a warning color and text at 180 characters.
  5. Truncation never cuts inside a surrogate pair or an Arabic letter with its marks.
  6. The full pasted text stays in the input.
  7. The hint can be dismissed for the session.
  8. The counter text is read by screen readers once.
- **Data:** none new.
- **API and events:** `GET /api/search`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/query-truncate.ts` (new).
- **Dependencies:** PGS-061
- **Acceptance:**
  - [ ] Truncate at 200.
  - [ ] No split pairs.
  - [ ] Server rejects over cap.
- **Test plan:** truncate tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-806 [ ] Planner row and plan states

- **Parent / sub-features:** deepens PGS-070. Children .1 rules, .2 states, .3 errors.
- **What it does:** The row appears only for five or more words, per PGS-070 rule 1.
- **Rules and edge cases:**
  1. The row appears only for five or more words, per PGS-070 rule 1.
  2. The plan shows editable chips and nothing runs until confirmed, per rule 2.
  3. A plan with zero queries is a failure with a message, per rule 4.
  4. Results from a plan carry the plan chip, per rule 6.
  5. A plan cannot include external sources, per rule 5.
  6. Editing a chip removes the plan label for that chip.
  7. Cancel discards the plan and keeps the typed query.
  8. Plans are session only unless saved as a search.
- **Data:** none new.
- **API and events:** `POST /api/search/nl`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/PlanRow.tsx` (new).
- **Dependencies:** PGS-070
- **Acceptance:**
  - [ ] Nothing runs unconfirmed.
  - [ ] Zero queries is failure.
  - [ ] Plan chip on results.
- **Test plan:** planner tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-807 [ ] Planner setup and limits

- **Parent / sub-features:** deepens PGS-070. Children .1 rules, .2 states, .3 errors.
- **What it does:** With no key configured the row explains and links to settings and never falls back silently, per PGS-070 rule 3.
- **Rules and edge cases:**
  1. With no key configured the row explains and links to settings and never falls back silently, per PGS-070 rule 3.
  2. The per minute cap shows a try again in N seconds state, per rule 7.
  3. The planner never widens beyond the user data, per rule 5.
  4. A provider error shows the reason and keeps the typed query.
  5. A timeout after 20 seconds shows a retry action.
  6. The cap is a labeled proposal of 10 plans per minute.
  7. The countdown is announced politely to screen readers.
  8. A rate limited call is not retried automatically.
- **Data:** none new.
- **API and events:** `POST /api/search/nl` (exists).
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/server/handlers/search/nl` (exists).
- **Dependencies:** PGS-070
- **Acceptance:**
  - [ ] No silent fallback.
  - [ ] Cap shows countdown.
  - [ ] Timeout offers retry.
- **Test plan:** limit tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
