# 33.02 One entry per day

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix JRA (JRN is taken, see `01-journal-entry-shape.md`). Grounded in the `journal_date_idx` unique index in `packages/db/src/schema.ts`, `upsertJournalEntry` in `packages/db/src/repos/journal.ts`, and the day-key helpers in `packages/core/src/streaks.ts`.

### JRA-201 The unique date index and the select-then-insert upsert

- **Parent / sub-features:** area 33. Siblings JRA-202 (which day is today), JRA-203 (back and future dates), JRA-204 (consumers that count days).
- **What it does:** AS-BUILT: there is at most one journal row per date, enforced by the unique index `journal_date_idx`. The upsert reads the row for the date first, then updates or inserts. DISC-392 in `../26-local-sync-device-discovery/102-db-repos-planning-focus.md` says journal writes run inside `withTransaction`, and every write path now does: the upsert opens one at `packages/db/src/repos/journal.ts:108`, the delete at line 166, and `setJournalAiInsight` at line 186. The earlier reading that only the insight write was transactional is out of date.
- **Rules and edge cases:**
  - 1. `upsertJournalEntry` runs a select and then an insert as separate statements on the plain handle, with no `ON CONFLICT` clause. Two writers that both see no row for a date race, and the second insert fails on the unique index.
  - 2. The failure surfaces as a thrown error from the route handler. The person sees no message on the page because the save mutation has no error handler.
  - 3. The XP award is a separate insert (`awardXp` with source `journal` and `meta.date`) made after the row insert. If it throws, the row stays and the next write returns `created: false`, so the XP is lost for that day.
  - 4. Nothing prevents two XP events for one date by another route, because `xp_events` has no unique key on `meta.date`. Only the `created` flag guards it.
  - 5. A restore or sync that inserts a row for a date that already exists is matched by natural key and merged, not inserted (see JRA-702).
  - 6. Deleting the row for a date and writing again pays the XP a second time, since `created` is true again. No delete path ships today (JRA-701), so this is reachable only by direct database edits.
- **Data:** unique index on `journal_entries.date`.
- **API and events:** `POST /api/journal` returns 201 on create and 200 on update.
- **UI:** the page shows "Saved" with the XP on create and "Updated" otherwise.
- **Repo placement:** `packages/db/src/repos/journal.ts`, `packages/db/tests/notes-journal-repo.test.ts` (test "upserts journal entries, awarding XP only on first creation of the day").
- **Dependencies:** JRA-101, ECO-204.
- **Acceptance:**
  - [ ] Two concurrent first writes for one date leave one row and one XP event.
  - [ ] A failed XP insert rolls the row back or is retried, so the day is never created without its award.
  - [ ] The unique-index failure returns a readable error to the page.
- **Test plan:** repo test that wraps the insert and the award in one transaction and forces the award to throw; a two-writer test on a file database.
- **Sources:** `packages/db/src/repos/journal.ts` (verified), `packages/db/src/schema.ts` (verified), `packages/db/src/repos/xp.ts` (verified, `awardXp`), `packages/db/tests/notes-journal-repo.test.ts` (verified), `../26-local-sync-device-discovery/102-db-repos-planning-focus.md` (verified).
- **Baseline:** `[~]` one row per date holds; the write is not atomic with its award: `packages/db/src/repos/journal.ts`.
- **Arabic and RTL:** no direction-specific behavior; the key is an ASCII date.

### JRA-202 Which day is "today" for each caller

- **Parent / sub-features:** JRA-201.
- **What it does:** The day an entry lands on depends on the caller. The web page sends the browser's offset and its own local date. The MCP tool, the CLI and the dashboard use the UTC date.
- **Rules and edge cases:**
  - 1. The page computes `tz = new Date().getTimezoneOffset()`, which is negative east of UTC, and posts both `date` and `tzOffset`. `dayKey(d, offset)` subtracts the offset in minutes, so the page's date is the local date.
  - 2. `journal_write` and `journal write` call `dayKey(new Date(), 0)`, the UTC date. For a person at UTC+2 a note written at 23:30 UTC (01:30 local on the next day) lands on the earlier date: 2026-11-29 instead of 2026-11-30.
  - 3. The dashboard route computes `today = dayKey(now)` with no offset, so its `journalDoneToday` check looks at the UTC date. A person who saved today's entry from the page after local midnight but before UTC midnight still sees "Log a small win" on the agenda.
  - 4. The offset schema accepts integers from -840 to 840 and defaults to 0, so a request without `tzOffset` is bucketed by UTC.
  - 5. A page left open across local midnight keeps its prefilled form. Because `today` is recomputed each render, the next save posts the old text to the new date (JRA-801).
  - 6. A daylight-saving change between request and save does not matter, since the offset is read fresh for each request.
- **Data:** no new data.
- **API and events:** `tzOffset` query or body parameter on `/api/journal`, `/api/journal/weekly`, `/api/journal/ai`.
- **UI:** the daily view header shows the date the save will use.
- **Repo placement:** `packages/core/src/streaks.ts` (`localDayKey`, `dayKey`), `apps/web/src/lib/api.ts` (`tzOffsetSchema`, `tzOffsetFromQuery`), `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Dependencies:** AGD-107 for the UTC agenda day derivation; JRA-201.
- **Acceptance:**
  - [ ] A note written by the CLI at 01:30 local time at UTC+2 lands on the local date, or the CLI states it uses UTC.
  - [ ] The dashboard agenda and the page agree on whether today is journaled at every hour of the day.
  - [ ] Each surface states which timezone it uses for the day.
- **Test plan:** unit test of `dayKey` at 23:30 UTC with offsets 0 and -120; handler test for the dashboard with a fake clock after local midnight.
- **Sources:** `packages/core/src/streaks.ts` (verified), `apps/web/app/journal/page.tsx` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified), `apps/cli/src/commands/lifestyle.ts` (verified), `apps/web/src/server/handlers/dashboard/route.ts` (verified), `apps/web/src/lib/api.ts` (verified).
- **Baseline:** `[~]` the web page is local-day correct; MCP, CLI and dashboard use UTC: `apps/web/src/server/handlers/dashboard/route.ts`.
- **Arabic and RTL:** the key is a Gregorian ISO date. Display in a Hijri calendar is a display concern owned by the calendar settings in `../13-settings-i18n/`.

### JRA-203 Back dates and future dates

- **Parent / sub-features:** JRA-201, JRA-104.
- **What it does:** The route accepts any real calendar date for an entry. Nothing limits how far back or forward a person can write, and each new date pays XP once.
- **Rules and edge cases:**
  - 1. `calendarDay` accepts `YYYY-MM-DD` only when it is a real date, so `2026-02-30` is refused with a zod error while `2099-01-01` is accepted.
  - 2. A future-dated entry is stored and pays 15 XP. It then shows in the weekly view only if that week is requested by `weekStart`.
  - 3. Ten past dates written in one sitting pay ten times 15 XP. `XP_REWARDS.journal` is 15 and ECO-204 states no cap on how often a source can pay in a day.
  - 4. The page itself only writes today's date. Back dates come from the API, the MCP tool and the CLI, which all take a `date` argument.
  - 5. `journal/ai` also accepts any date and will create a row for it (JRA-104).
  - 6. A future entry never appears in "today" checks, so it is invisible to the agenda until that day arrives, and then it makes the day look already done.
- **Data:** no new data.
- **API and events:** `date` field in `POST /api/journal`, `--date` on the CLI, `date` on `journal_write`.
- **UI:** no date picker exists in the daily view.
- **Repo placement:** `apps/web/src/lib/query-params.ts` (`calendarDay`), `apps/web/src/server/handlers/journal/route.ts`.
- **Dependencies:** JRA-201, ECO-204.
- **Acceptance:**
  - [ ] The spec states the allowed date window (a `proposal` is from the first entry date to today plus one day).
  - [ ] XP for a back-dated first entry is paid or withheld according to a written rule.
  - [ ] A future date is refused with a readable message.
- **Test plan:** handler tests for `2026-02-30`, a date far in the future, and a date 30 days back.
- **Sources:** `apps/web/src/lib/query-params.ts` (verified), `apps/web/src/server/handlers/journal/route.ts` (verified), `packages/core/src/xp.ts` (verified, `journal: 15`), `../31-learning-economy-and-forest-world/02-reward-table-and-xp-sources.md` (verified).
- **Baseline:** `[x]` any real date is accepted: `apps/web/src/server/handlers/journal/route.ts`. `[ ]` no window and no XP rule for back dates.
- **Arabic and RTL:** no direction-specific behavior in the stored date.

### JRA-204 Everything that counts journal rows as days

- **Parent / sub-features:** JRA-201, JRA-104.
- **What it does:** Several features treat one row as one journaled day. The unique index makes that reasonable, but the rows are not filtered for content.
- **Rules and edge cases:**
  - 1. `packages/db/src/repos/quests.ts` counts all rows with `count(*)` and passes the result as `journalEntries` to the achievement checks.
  - 2. The `journal_7` achievement, "One Honest Week", passes at `journalEntries >= 7`. The name says a week, but seven rows from any seven dates satisfy it.
  - 3. The dashboard builds the "Log a small win" agenda item from `journalDoneToday` in `packages/core/src/agenda.ts`, which is true when any row exists for the UTC date.
  - 4. The coach branch of `apps/web/src/server/handlers/ai/transport/route.ts` counts entries over the last seven days using `gte` on the date, with no upper bound.
  - 5. The weekly aggregate counts a day as having a mood only when mood is not null.
  - 6. Deleting entries (not shipped) would lower the achievement count but never revoke the unlocked achievement.
- **Data:** none.
- **API and events:** achievement unlock path in the motivation module.
- **UI:** the achievements list and the Next Up card.
- **Repo placement:** `packages/db/src/repos/quests.ts`, `packages/core/src/motivation.ts`, `packages/core/src/agenda.ts`.
- **Dependencies:** JRA-104, ECO-204.
- **Acceptance:**
  - [ ] "One Honest Week" counts days with written content, or its description is changed to match what it counts.
  - [ ] The agenda item and the page agree on the day.
- **Test plan:** `packages/core/tests/motivation.test.ts` already checks 6 and 7 entries; add a quests-level test with insight-only rows.
- **Sources:** `packages/db/src/repos/quests.ts` (verified), `packages/core/src/motivation.ts` (verified), `packages/core/src/agenda.ts` (verified), `apps/web/src/server/handlers/ai/transport/route.ts` (verified), `packages/core/tests/motivation.test.ts` (verified).
- **Baseline:** `[x]` the counts exist; `[ ]` no content filter: `packages/db/src/repos/quests.ts`.
- **Arabic and RTL:** the achievement title and description are English strings in `packages/core/src/motivation.ts`; localizing them belongs to the i18n lane.
