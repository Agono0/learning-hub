# Quotes pinned to goals

**Status:** reachable - `apps/web/src/server/handlers/goals/[id]/quotes/route.ts` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Folder 34 owns the quote library. Folder 19 (PLN-244 rewards, PLN-245 motivation dip) does not cover it.

Covers the join between motivational quotes and WOOP goals. Goal creation, WOOP fields and goal lifecycle belong to the planning area (folder 19, entries PLN-244 and PLN-245, which were not on the branch when this was written, so this file describes only the quote side).

### QTS-401 Goal and quote pin table

- **Parent / sub-features:** QTS-101 related; boundary to PLN-244 and PLN-245
- **What it does:** A goal can have several motivational quotes pinned to it through a join table, with a unique pair so the same quote cannot be pinned twice. The repo offers link, unlink and list functions. Deleting a goal removes its pins in the same transaction. No web page, API route, MCP tool or CLI command uses these functions today, so pins exist only at the data layer and in tests.
- **Rules and edge cases:**
  1. `linkGoalQuote` uses insert with conflict do nothing on the unique index `goals_quotes_pair_idx`, so pinning twice is a safe no-op and returns nothing to tell the caller.
  2. Neither table has a foreign key in the schema (plain integer columns). `linkGoalQuote` does not check that the goal or quote exists, so a pin to id 42 works in the repo test even with no quote 42.
  3. `deleteGoal` deletes pins then the goal in one transaction. `deleteQuote` does not touch pins, a separate problem covered in QTS-403.
  4. `listGoalQuotes` returns only quote ids in table order, with no ordering column, so a pinned list has no user-defined order.
  5. Sync treats the pair as a strict-parent child of both goals and quotes (`strictParent: true` on both). A pin whose goal or quote is missing on the receiving device must be held back, not applied, which matters if a quote is deleted on one device.
- **Data:** Table `goals_quotes`: `goal_id` integer, `quote_id` integer, unique index `goals_quotes_pair_idx` on both. Sync natural key `goal:<goalId>:quote:<quoteId>`. No migration.
- **API and events:** Repo only: `linkGoalQuote`, `unlinkGoalQuote`, `listGoalQuotes`. No route. No events.
- **UI:** None built. Proposal: a "Pin a quote" picker on the goal detail view and a pinned-quote strip.
- **Repo placement:** `packages/db/src/schema.ts` `goalsQuotes`; `packages/db/src/repos/goals.ts`; `packages/db/src/sync.ts`; tests in `packages/db/tests/goals-quests-repo.test.ts`.
- **Dependencies:** Planning folder 19 (PLN-244, PLN-245); QTS-101, QTS-303.
- **Acceptance:**
  - [ ] Pinning the same quote to a goal twice leaves one row.
  - [ ] Deleting a goal removes its pins.
  - [ ] A sync apply of a pin with a missing quote is deferred, not inserted.
- **Test plan:** Existing repo test covers link, list and goal-delete cascade; add tests for duplicate link and quote delete once cleanup is built.
- **Sources:** `packages/db/src/repos/goals.ts` (read); `packages/db/src/schema.ts` (read); `packages/db/src/sync.ts` (read, lines for natural key and parent map); `packages/db/tests/goals-quests-repo.test.ts` (read).
- **Baseline:** [x] implemented: `listQuotesForGoal`, `GET/POST/DELETE /api/goals/[id]/quotes` (`apps/web/src/server/handlers/goals/[id]/quotes/route.ts`) and `GoalQuotePins.tsx`.
- **Arabic and RTL:** No direction-specific behavior at the data layer. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-402 Single featured quote on a goal

- **Parent / sub-features:** QTS-401 sibling; boundary to PLN-244 and PLN-245
- **What it does:** Separately from the join table, the goals record has its own optional `quoteId`, set on create and on update. It names one quote as the goal's featured quote. The two mechanisms overlap: one is a single reference on the goal, the other is a many-to-many pin list. The product has to choose which one the goal screen shows, or define the single id as the first among the pins.
- **Rules and edge cases:**
  1. `createGoal` stores `quoteId` as given or null. `updateGoal` changes it only when the patch includes the field, so omitting it keeps the old value and passing null clears it.
  2. Sync maps `goals.quote_id` to the quotes table as a non-strict parent (`strictParent: false`), so a goal can arrive before its quote and keep a pointer that resolves later.
  3. If the featured quote is deleted, the goal keeps a stale `quoteId`. Nothing in `deleteQuote` clears it.
  4. No code was found that reads the featured quote for display. A search of the repository found `linkGoalQuote` used only by the goals repo and its test.
  5. Both mechanisms can name different quotes for the same goal. Any UI must define precedence, for example pins override the single id, before shipping.
- **Data:** Column `goals.quote_id` integer null (name taken from the sync parent map and the repo field `quoteId`; the schema column line was not read). No new migration.
- **API and events:** Repo inputs `CreateGoalInput.quoteId` and `PatchGoalInput.quoteId` in `packages/db/src/repos/goals.ts`. No route read in this pass.
- **UI:** None built. Proposal: show the featured quote on the goal card; fall back to the daily quote when empty.
- **Repo placement:** `packages/db/src/repos/goals.ts`; `packages/db/src/sync.ts`; goal handlers under `apps/web/src/server/handlers/` (not read, so unknown).
- **Dependencies:** Planning folder 19 (PLN-244, PLN-245) must confirm which entry owns the goal screen; QTS-401.
- **Acceptance:**
  - [ ] Clearing `quoteId` with null on update stores null.
  - [ ] Deleting the featured quote clears or ignores the stale `goals.quoteId`.
  - [ ] The goal screen states whether pins or the single id wins.
- **Test plan:** Repo test for create, patch and clear; test that a deleted quote does not leave a visible broken reference.
- **Sources:** `packages/db/src/repos/goals.ts` (read); `packages/db/src/sync.ts` (read, parent map).
- **Baseline:** [~] `packages/db/src/repos/goals.ts` stores the id; display is not found in the files read.
- **Arabic and RTL:** No direction-specific behavior. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-403 Orphan pins after a quote or goal is removed

- **Parent / sub-features:** QTS-401 child; related QTS-303
- **What it does:** The pin table has no foreign keys, so a pin can outlive either side. Deleting a goal cleans its pins. Deleting a quote does not, and neither does a sync that removes a quote. The leftover rows point at ids that no longer exist, and a later quote can reuse an id after a database reset or restore, so an old pin could attach itself to an unrelated quote.
- **Rules and edge cases:**
  1. `deleteGoal` removes pins and the goal in one transaction. `deleteQuote` runs a single delete on `quotes` and leaves `goals_quotes` alone.
  2. `listGoalQuotes` returns ids with no join, so a caller that then loads each quote gets null for the orphans and must filter them.
  3. The `goals.quoteId` single pointer has the same problem (QTS-402): it is also left behind after a quote delete.
  4. Because the primary key is autoincrement, ids are not reused within one database, but a restore from backup into a fresh database can reuse them.
  5. A clean-up must run inside the same transaction and tombstone path as the delete, or sync will not remove the pins on other devices.
- **Data:** Proposal: delete from `goals_quotes` where `quote_id` equals the id inside `deleteQuote`, and null `goals.quote_id`. No migration.
- **API and events:** Repo change only.
- **UI:** None.
- **Repo placement:** `packages/db/src/repos/quotes.ts` `deleteQuote`; `packages/db/src/repos/goals.ts`.
- **Dependencies:** QTS-303, QTS-401, QTS-402, QTS-601.
- **Acceptance:**
  - [ ] After deleting a quote, no `goals_quotes` row references it.
  - [ ] After deleting a quote, a goal that featured it has a null `quoteId`.
  - [ ] `listGoalQuotes` never returns an id with no quote row.
- **Test plan:** Repo test: pin, delete the quote, assert the pin and the featured id are gone.
- **Sources:** `packages/db/src/repos/quotes.ts` (read); `packages/db/src/repos/goals.ts` (read); `packages/db/src/schema.ts` (read).
- **Baseline:** [x] implemented: `deleteQuote` removes the quote's `goals_quotes` pins and clears `goals.quote_id` in one transaction (`packages/db/src/repos/quotes.ts`).
- **Arabic and RTL:** No direction-specific behavior. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.
