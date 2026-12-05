# 67.4 Quotes, ideas and the curated seed as built on main (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/quotes.ts`, `packages/db/src/repos/ideas.ts`, `packages/db/src/seed.ts`, `packages/db/src/starter-catalog.ts`, `packages/core/src/ideas.ts`, `apps/web/src/server/handlers/quotes/route.ts` and `ideas/[id]/route.ts`. None of these four behaviors has an entry on the spec tip. Nothing here was executed; every rule was read in code.

### DBE-131 Deleting a quote also unpins it from goals

- **Parent / sub-features:** DBE. Children: DBE-132 to DBE-134.
- **What it does:** `deleteQuote` removes the quote's goal pins and clears `goals.quote_id` on any goal that featured it, then deletes the quote, all in one transaction.
- **Rules and edge cases:**
  1. Order inside the transaction: delete the `goals_quotes` rows for the quote, null `goals.quote_id` where it matches, then delete the quote. The unique index on `(goal_id, quote_id)` means at most one pin row per pair.
  2. The tombstone is prepared before the transaction with `pendingTombstone('quotes', id, ...)` and committed only when a row was actually deleted, so a delete of an id that does not exist leaves no tombstone.
  3. The function returns false when the quote did not exist. The goal cleanup still ran, which is harmless because nothing matched.
  4. Before this change the delete was a bare `DELETE` and a goal could keep a `quote_id` pointing at a row that no longer existed.
  5. No HTTP route calls it. On main the only callers are tests (`quotes-repo.test.ts`, `quotes-ideas-repo.test.ts`, `seed-curated-quotes.test.ts`, `sync-delete-tombstones.test.ts`), so quote deletion is not reachable from the web app today.
- **Data:** `quotes`, `goals_quotes`, `goals.quote_id`, `sync_tombstones`.
- **API and events:** none. `apps/web/src/server/handlers/quotes/route.ts` serves GET, POST and PATCH only; there is no DELETE.
- **UI:** N/A (no screen can delete a quote; `apps/web/app/quotes/page.tsx` lists and favourites them).
- **Repo placement:** `packages/db/src/repos/quotes.ts` (`deleteQuote`); schema in `packages/db/src/schema.ts` (`goals.quoteId`, `goalsQuotes`).
- **Dependencies:** DBE-102 (the tombstone pattern), `withTransaction` in `packages/db/src/transaction.ts`.
- **Acceptance:**
  - [ ] Deleting a pinned quote leaves no `goals_quotes` row for it.
  - [ ] A goal that featured the quote has `quote_id` null afterwards.
  - [ ] Deleting an unknown id returns false and writes no tombstone.
- **Test plan:** `packages/db/tests/quotes-repo.test.ts`, `quotes-ideas-repo.test.ts`, `sync-delete-tombstones.test.ts`.
- **Sources:** `packages/db/src/repos/quotes.ts` lines 169 to 183 (read); `packages/db/src/schema.ts` lines 621 and 747 to 753 (read).
- **Baseline:** [x] shipped; no route exposes it.
- **Arabic and RTL:** none; the cascade works on ids.

### DBE-132 The daily quote says whether a filter applied

- **Parent / sub-features:** DBE. Parent DBE-131. Siblings DBE-133 and DBE-134.
- **What it does:** `getDailyQuote` returns `filtered` alongside the quote and the date, so a client can tell a pick from the requested tag or search from a fallback to the whole library.
- **Rules and edge cases:**
  1. `filtered` is true only when a tag or a search was requested and the filtered list is not empty. With no request, or with a request that matched nothing, it is false.
  2. An empty library answers `{ quote: null, date, filtered: false }` without touching the selection.
  3. When the filter matches nothing, the pick falls back to the whole library, which is the older behavior, and `filtered` is false so the fallback is visible.
  4. A throw inside core `dailyQuote` answers a null quote with `filtered: false` rather than propagating.
  5. The route passes `tag` and the lower-cased `q` through and returns the field as part of `{ quote, date, filtered }`.
- **Data:** reads `quotes`.
- **API and events:** `GET /api/quotes?mode=daily&tag=&q=`.
- **UI:** `apps/web/app/quotes/page.tsx` reads the daily quote but types the response as `{ quote, date }` and ignores `filtered` (line 34).
- **Repo placement:** `packages/db/src/repos/quotes.ts` (`getDailyQuote`); `apps/web/src/server/handlers/quotes/route.ts` (`GET`).
- **Dependencies:** `dailyQuote` in `packages/core/src`.
- **Acceptance:**
  - [ ] A tag that matches nothing answers a quote from the whole library with `filtered: false`.
  - [ ] A tag that matches something answers `filtered: true`.
  - [ ] No tag and no search answers `filtered: false`.
- **Test plan:** `packages/db/tests/quotes-repo.test.ts`.
- **Sources:** `packages/db/src/repos/quotes.ts` lines 77 to 105 (read); `apps/web/src/server/handlers/quotes/route.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the search term is lower-cased before it is used; Arabic text has no case, so the term is compared as written.

### DBE-133 An idea cannot be promoted to a project twice

- **Parent / sub-features:** DBE. Parent DBE-131. Sibling DBE-134.
- **What it does:** `updateIdea` promotes an idea to a project only when it has no `projectId` yet and its stage is not already `project`, so a repeated promote request cannot spawn a second project row.
- **Rules and edge cases:**
  1. The guard is `patch.promote && existing.projectId == null && existing.stage !== 'project'`. Without it, every call with `promote` ran `promoteToProject` again.
  2. A promoted idea keeps its existing project id; a second request changes nothing and answers the idea as it stands.
  3. The stage check covers a row whose `project_id` was never written but whose stage already says `project`, which is what a partially applied promotion leaves.
  4. The promotion itself is unchanged: core `promoteToProject` builds the project fields from the idea and the repo writes them in the same transaction as the idea update.
  5. The guard is in the repo, so both entry points get it: the web `PATCH /api/ideas/:id` handler and the MCP tool that describes itself as stage, resurface and promote-to-project.
- **Data:** `ideas` (`stage`, `project_id`), `projects`.
- **API and events:** `PATCH /api/ideas/:id` with `{ promote: true }` (web); the MCP tool in `apps/mcp/src/tools/` routes through `apps/server/src/routes/ideas.ts`.
- **UI:** `apps/web/app/ideas/page.tsx` shows the promote action.
- **Repo placement:** `packages/db/src/repos/ideas.ts` (`updateIdea`); `packages/core/src/ideas.ts` (`promoteToProject`).
- **Dependencies:** `promoteToProject` in core; `apps/web/src/server/handlers/ideas/[id]/route.ts` and `apps/server/src/routes/ideas.ts` as the two callers.
- **Acceptance:**
  - [ ] Promoting a promoted idea leaves one project row.
  - [ ] An idea whose stage is `project` is not promoted again.
  - [ ] The first promote still creates the project and sets `project_id`.
- **Test plan:** `packages/db/tests/quotes-ideas-repo.test.ts` covers the ideas repo; no test names the double-promote case.
- **Sources:** `packages/db/src/repos/ideas.ts` lines 178 to 215 (read); `packages/core/src/ideas.ts` line 241 (read).
- **Baseline:** [x] shipped; the double-promote case has no test.
- **Arabic and RTL:** none; the guard reads ids and a stage string.

### DBE-134 A curated quote the user deleted stays deleted

- **Parent / sub-features:** DBE. Parent DBE-131. Sibling DBE-133.
- **What it does:** Both seed paths skip a curated quote whose natural key is in `sync_tombstones`, so re-running the seed does not bring back a quote the user removed.
- **Rules and edge cases:**
  1. The key is `computeRecordNaturalKey('quotes', { text, author })`, which is `txt:<text>:author:<author>`. The filter keeps a curated quote only when its text is missing and its key is not tombstoned.
  2. `starter-catalog.ts` skips the check entirely when the caller passed its own database handle and that handle is not the global one, because tombstones live in the global database. The comment names the same rule as `pendingTombstone` for a custom database.
  3. `seed.ts` has no such guard: it is a script against the global database, so it always reads the tombstones.
  4. The tombstone list is read once per seed run, not per quote.
  5. Everything else about the seed is unchanged: only rows whose exact text is missing are inserted, and the insert is in the seed's transaction.
- **Data:** `quotes` (read and insert), `sync_tombstones` (read).
- **API and events:** `apps/web/src/server/handlers/starter/route.ts` (`installStarterPack`), the CLI command in `apps/cli/src/commands/system.ts` and the MCP tool in `apps/mcp/src/tools/system.ts`. `packages/db/src/seed.ts` runs as a script and calls `main()` at module load.
- **UI:** N/A (the starter pack is installed from the CLI, the MCP tool or the starter route; no screen edits it).
- **Repo placement:** `packages/db/src/starter-catalog.ts` (`seedCuratedData`, `installStarterPack`); `packages/db/src/seed.ts` (`main`).
- **Dependencies:** DBE-102 (`listTombstones`), DBE-131 (the delete that writes a quotes tombstone).
- **Acceptance:**
  - [ ] Deleting a curated quote and re-running the seed leaves it deleted.
  - [ ] A curated quote that was never deleted is inserted once.
  - [ ] A seed into a caller-supplied database ignores the global tombstones.
- **Test plan:** `packages/db/tests/seed-curated-quotes.test.ts`.
- **Sources:** `packages/db/src/starter-catalog.ts` lines 1247 to 1290 and 1386 to 1396 (read); `packages/db/src/seed.ts` lines 758 to 800 and 832 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the match is on the exact stored text, so an Arabic quote matches only the same characters, including diacritics.
