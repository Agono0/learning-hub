# 33.01 Journal entry shape

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `apps/web/tests/routes-smoke.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix note: the letters JRN are already used by `../13-settings-i18n/76-journal-settings-depth.md` (JRN-001 to JRN-005), so this folder takes the next letter of the same word and uses JRA. Grounded in `packages/core/src/journal.ts`, `packages/db/src/repos/journal.ts`, the `journalEntries` table in `packages/db/src/schema.ts`, and the handlers under `apps/web/src/server/handlers/journal/`. Reflection text here is private to the person who wrote it.

### JRA-101 The journal row and its four content fields

- **Parent / sub-features:** area 33. Siblings JRA-102 (validation), JRA-103 (partial updates), JRA-104 (rows that carry only an insight).
- **What it does:** AS-BUILT: a journal entry is one row of `journal_entries` with `id`, `date` (YYYY-MM-DD text), `mood` (nullable integer), `smallWins`, `gratitude`, `worryDump` (all nullable text), `aiInsight` (nullable text) and `createdAt`. This differs from PLN-253 in `../19-study-planning/16-session-review-and-journal.md`, which describes a `journal_entries` table with `user_id` and a single `body` column. The divergence stays open for reconciliation. DISC-392 in `../26-local-sync-device-discovery/102-db-repos-planning-focus.md` matches the shipped shape.
- **Rules and edge cases:**
  - 1. The table has no `updated_at` and no `user_id`. Any feature that needs "last edited" or a per-person scope needs a new migration (numbers start at 040).
  - 2. The date column is plain text with no format check at the database. The web route checks it with `calendarDay`, but the repository functions accept any string, so a direct caller can store `2026-13-45`.
  - 3. `mood` is an integer in the column, but nothing at the database limits it to 1 to 5. The limit lives in `validateJournalEntry` and in the web route's zod schema, so the MCP schema and the CLI flag parser each apply the 1 to 5 range on their own, and any other caller applies none.
  - 4. `createdAt` defaults to the time of the first write, so it is the only timestamp and it never moves on an edit.
  - 5. The four text fields store `null` for "nothing written". A caller that sends an empty string stores an empty string, which later reads as present to any code that tests `!= null`.
  - 6. `aiInsight` is not one of the three fields a person writes, and it is excluded from the entry input type `JournalEntryInput`.
- **Data:** table `journal_entries` as above, unique index `journal_date_idx` on `date`. No dedicated migration creates the table in `packages/db/src/migrations/`; the full-text shadow `fts_journal` is added by `018-fts-omni.ts`.
- **API and events:** `GET` and `POST /api/journal`. No events are emitted.
- **UI:** `apps/web/app/journal/page.tsx`, daily view with a mood row and three text areas.
- **Repo placement:** `packages/db/src/schema.ts` (`journalEntries`), `packages/db/src/repos/journal.ts` (`JournalEntryRow`).
- **Dependencies:** PLN-253, DISC-392, JRN-001.
- **Acceptance:**
  - [ ] A reader of this spec can list every column of `journal_entries` and match it to `schema.ts`.
  - [ ] A change that adds `updated_at` or `user_id` ships with a numbered migration and a repo test.
  - [ ] PLN-253 is reconciled with the shipped shape or the divergence is recorded.
- **Test plan:** a schema snapshot test that fails when a column is added without a migration; a repo test that a blank string and `null` are distinguishable.
- **Sources:** `packages/db/src/schema.ts` (verified), `packages/db/src/repos/journal.ts` (verified), `packages/db/src/migrations/018-fts-omni.ts` (verified), `../19-study-planning/16-session-review-and-journal.md` (verified).
- **Baseline:** `[x]` the table and repo exist: `packages/db/src/schema.ts`.
- **Arabic and RTL:** no direction-specific behavior in the row; text columns hold any Unicode. Direction is decided when the text is displayed.

### JRA-102 Validation and trimming at the web route

- **Parent / sub-features:** JRA-101, JRA-103.
- **What it does:** When the Save button posts a day, the route trims each text field, turns a blank field into `null`, and runs `validateJournalEntry`. An entry with a valid mood and no text is accepted. An entry with nothing at all is refused with status 400 and a message asking for a small win, a gratitude, or a worry dump.
- **Rules and edge cases:**
  - 1. `validateJournalEntry` in `packages/core/src/journal.ts` accepts an entry when any of the three text fields has non-space content, or when mood is set.
  - 2. A mood of 0, 6, 2.5 or a string fails with "Mood must be an integer 1-5." The route's zod schema (`z.number().int().min(1).max(5)`) fails first, so the web client sees a zod error rather than the validator's sentence.
  - 3. Trimming applies to both ends, so leading blank lines in a worry dump are lost on save, and a field holding only spaces becomes `null`.
  - 4. The route sets no maximum length. A multi-megabyte paste is stored as sent, while the MCP tool caps small wins and gratitude at 2,000 characters and the worry dump at 4,000.
  - 5. The MCP tool `journal_write` and the CLI `journal write` do not call `validateJournalEntry` at all, so an empty call creates an empty row (see JRA-104 for the consequences).
  - 6. The validator's mood check never sees fractional moods from the web, because zod rejects them first, but `moodEmoji` tolerates them for display.
- **Data:** no new data; validation is pure.
- **API and events:** `POST /api/journal` returns 400 with `{ error, errors }` on failure.
- **UI:** the daily view shows the save result in `savedMsg`; the page has no inline error display for a 400, so a failed save shows nothing.
- **Repo placement:** `packages/core/src/journal.ts` (`validateJournalEntry`), `apps/web/src/server/handlers/journal/route.ts`, `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`.
- **Dependencies:** JRA-101.
- **Acceptance:**
  - [ ] A blank form posts a 400 and creates no row.
  - [ ] Whitespace-only fields store `null`.
  - [ ] The web route and the MCP tool apply the same length limits.
- **Test plan:** `packages/core/tests/motivation.test.ts` already covers the validator; add a handler test for a whitespace-only body and for an over-length field, and an MCP tool test for a call with no arguments.
- **Sources:** `packages/core/src/journal.ts` (verified), `apps/web/src/server/handlers/journal/route.ts` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified), `apps/cli/src/commands/lifestyle.ts` (verified), `packages/core/tests/motivation.test.ts` (verified).
- **Baseline:** `[~]` the web route validates; the MCP tool and CLI bypass it and the web route has no length cap: `apps/web/src/server/handlers/journal/route.ts`.
- **Arabic and RTL:** trimming uses JavaScript `trim`, which removes Unicode whitespace including the no-break space, but not zero-width direction marks. A field holding only a right-to-left mark counts as written.

### JRA-103 Partial updates: what an omitted field and a null field mean

- **Parent / sub-features:** JRA-101, JRA-102.
- **What it does:** Writing the same day again updates the existing row. A field that is `undefined` keeps its stored value. A field that is `null` clears it. The three callers use these two meanings differently.
- **Rules and edge cases:**
  - 1. `upsertJournalEntry` sets each column to the input value when the input is not `undefined`, and otherwise keeps the existing one.
  - 2. The web page always posts all four fields. A blank text area arrives as `null`, so clearing the small-wins box and saving erases that field.
  - 3. The MCP tool and the CLI omit fields they were not given, so they can never erase a field. They also cannot clear mood, since the MCP schema for mood is `optional()` without `nullable()`.
  - 4. The page pre-fills the form from the stored entry only while the form is untouched (`untouched` in `page.tsx`). If the person types in one box before the stored entry loads, the other boxes stay empty and a save sends `null` for them, which erases stored text.
  - 5. A save from the Metacognitive Studio posts the existing small-wins state plus the new text, so it depends on the same pre-fill having run.
  - 6. The update path does not touch `aiInsight`, so saving text never discards a stored insight, even when the text the insight described has changed.
- **Data:** no new data.
- **API and events:** `POST /api/journal` responds 201 on create and 200 on update with `{ entry, created, xpAwarded }`.
- **UI:** the daily view; the "Updated" message appears for an update.
- **Repo placement:** `packages/db/src/repos/journal.ts` (`upsertJournalEntry`), `apps/web/app/journal/page.tsx`.
- **Dependencies:** JRA-102.
- **Acceptance:**
  - [ ] Saving with only mood changed leaves the three text fields as they were when they are sent as stored.
  - [ ] A save before the stored entry has loaded is blocked or merged, not sent as nulls.
  - [ ] The MCP tool offers a way to clear a field, or the spec states that it cannot.
- **Test plan:** repo test for `undefined` versus `null`; a UI test that types into one box while the stored-entry request is pending.
- **Sources:** `packages/db/src/repos/journal.ts` (verified), `apps/web/app/journal/page.tsx` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified).
- **Baseline:** `[~]` partial updates work in the repo, but the pending-load race is unguarded: `apps/web/app/journal/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.

### JRA-104 Rows that exist only because an insight was written

- **Parent / sub-features:** JRA-101, JRA-203.
- **What it does:** Asking for a reflection on a day with no entry creates a row that holds only `aiInsight`. That row looks like a journal day to every part of the app that counts rows.
- **Rules and edge cases:**
  - 1. `setJournalAiInsight` inserts `{ date, aiInsight }` when no row exists, inside `withTransaction`.
  - 2. The next time the person writes that day, `upsertJournalEntry` finds the row, returns `created: false` and `xpAwarded: 0`, so the 15 XP for a first entry of the day is never paid.
  - 3. The row counts toward `journalEntries` in `packages/db/src/repos/quests.ts`, which feeds the `journal_7` achievement, so seven insight-only rows unlock "One Honest Week".
  - 4. The dashboard's `journalDoneToday` check looks only for a row on today's date, so an insight-only row hides the "Log a small win" item from the agenda.
  - 5. The MCP tool and the CLI also create a row from an empty call, and that path does pay 15 XP.
  - 6. The weekly view reads moods only, so an insight-only row shows as a day with no mood.
- **Data:** a row with `mood`, `smallWins`, `gratitude`, `worryDump` all null and `aiInsight` set.
- **API and events:** `POST /api/journal/ai`.
- **UI:** none distinguishes such a row from an empty day.
- **Repo placement:** `packages/db/src/repos/journal.ts` (`setJournalAiInsight`), `packages/db/src/repos/quests.ts`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Dependencies:** JRA-101, JRA-203, JRA-204.
- **Acceptance:**
  - [ ] Counts, XP and the agenda treat a row with no written content as not journaled, or the spec states they do not.
  - [ ] An insight-only row followed by a real entry pays the first-entry XP or states that it does not.
- **Test plan:** repo test for insight then write on the same date; a quests test counting insight-only rows.
- **Sources:** `packages/db/src/repos/journal.ts` (verified), `packages/db/src/repos/quests.ts` (verified), `apps/web/src/server/handlers/dashboard/route.ts` (verified), `apps/web/tests/routes-smoke.test.ts` (verified, `journal/ai (item 6)` suite).
- **Baseline:** `[x]` the behavior is shipped and tested as an upsert; `[ ]` no rule separates written days from insight-only days: `packages/db/src/repos/journal.ts`.
- **Arabic and RTL:** no direction-specific behavior.
