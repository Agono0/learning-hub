# 67.2 Journal and physio as built on main (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/journal.ts`, `packages/db/src/repos/physio.ts`, `packages/core/src/physio.ts`, `packages/core/src/xp.ts`, `apps/web/src/server/handlers/journal/route.ts` and `apps/web/src/server/handlers/physio/route.ts`. The journal XP rule has no entry anywhere; folder 41 (`41-physiology-and-body-metrics/06-physio-gaps.md` line 69) lists the physio delete and the `clear` list as a proposal, and both ship on main, so that line is stale as of this commit. Nothing here was executed; every rule was read in code.

### DBE-111 The journal upsert is one transaction

- **Parent / sub-features:** DBE. Children: DBE-112 and DBE-113.
- **What it does:** `upsertJournalEntry` writes the day's entry and, on first creation, awards the journal XP inside a single transaction, and returns the entry with `created` and `xpAwarded`.
- **Rules and edge cases:**
  1. The whole read, update or insert and the XP award run inside `withTransaction`. Before this change the statements ran separately, so a crash could leave an entry with no XP or XP with no entry.
  2. An existing row is updated field by field: a field the caller leaves undefined keeps its stored value, and a field sent as null is written as null. `created` is false and `xpAwarded` is 0.
  3. A new row is inserted with every field it was given, nulls for the rest, and `created` true.
  4. `xpAwarded` is `XP_REWARDS.journal`, which is 15, or 0 when the day's XP was already paid (DBE-112).
  5. The transaction handle is used for the XP award, so `awardXp` writes in the same transaction as the entry.
- **Data:** `journal_entries` (`date`, `mood`, `smallWins`, `gratitude`, `worryDump`); `xp_events` through `awardXp`.
- **API and events:** `POST /api/journal` returns `{ entry, created, xpAwarded }` with status 201 when created and 200 otherwise.
- **UI:** `apps/web/app/journal/page.tsx` through `apps/web/src/components/journal/JournalHistoryPanel.tsx`.
- **Repo placement:** `packages/db/src/repos/journal.ts` (`upsertJournalEntry`).
- **Dependencies:** DBE-112 (the tombstone check), `awardXp` in `repos/xp.ts`, `XP_REWARDS` in `packages/core/src/xp.ts`.
- **Acceptance:**
  - [ ] A failed XP award rolls back the entry too.
  - [ ] A second save of the same day returns `created: false` and `xpAwarded: 0`.
  - [ ] A field omitted from the patch keeps its stored value.
- **Test plan:** `packages/db/tests/notes-journal-repo.test.ts`, `apps/web/tests/journal-history.test.ts`.
- **Sources:** `packages/db/src/repos/journal.ts` (read); `packages/core/src/xp.ts` line 41 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none in storage; the entry fields are free text and keep their script.

### DBE-112 A day pays its XP once, ever

- **Parent / sub-features:** DBE. Parent DBE-111. Siblings DBE-113.
- **What it does:** Before awarding XP for a new entry, the upsert looks for a deletion tombstone for that calendar day. If one exists, the day was deleted after it had been paid, so the rewrite is created with `xpAwarded: 0`.
- **Rules and edge cases:**
  1. The key is `computeRecordNaturalKey('journal_entries', { date })`, which is `date:<date>:type:<type>`, with the fallback `date:<date>:type:` when the helper returns null.
  2. The lookup is `listTombstones({ tableName: 'journal_entries', database })` and the comparison is exact on the key. A tombstone for another day does not affect this one.
  3. The rule exists to stop farming: without it a learner could delete a day, rewrite it and be paid again, any number of times.
  4. The tombstone is read from the database the caller passed when there is one, so a test database sees its own tombstones. The delete path (DBE-113) records into the same handle.
  5. A day that was never deleted has no tombstone and pays 15 XP on first creation as before.
- **Data:** `sync_tombstones` (read), `journal_entries`, `xp_events`.
- **API and events:** `POST /api/journal` surfaces the outcome only as `xpAwarded: 0`; no field says why.
- **UI:** `apps/web/app/journal/page.tsx` shows the entry; it does not show a per-day XP state, so a rewrite paying nothing is invisible on screen.
- **Repo placement:** `packages/db/src/repos/journal.ts` (`journalTombstoneKey`, the `paidBefore` check in `upsertJournalEntry`).
- **Dependencies:** DBE-102 (`listTombstones`), DBE-113 (the delete that writes the tombstone).
- **Acceptance:**
  - [ ] Creating a day pays 15 XP.
  - [ ] Deleting the day and creating it again pays 0.
  - [ ] A tombstone for a different day does not affect this one.
- **Test plan:** `packages/db/tests/notes-journal-repo.test.ts` covers the journal repo; `packages/db/tests/sync-delete-tombstones.test.ts` covers tombstones in general. No test is named for the delete-then-rewrite XP rule.
- **Sources:** `packages/db/src/repos/journal.ts` (read); `packages/db/src/sync.ts` (`case 'journal_entries'`, read).
- **Baseline:** [x] shipped; the rule has no test.
- **Arabic and RTL:** none; the key is a date string.

### DBE-113 `deleteJournalEntry` and the DELETE route

- **Parent / sub-features:** DBE. Parent DBE-111. Sibling DBE-112.
- **What it does:** Deletes the entry for a calendar day, records the day's tombstone in the same transaction, and keeps the XP the day already earned.
- **Rules and edge cases:**
  1. The delete and `recordDeletionTombstone` share one transaction, so a committed delete always has its tombstone. This differs from the `pendingTombstone` pattern (DBE-102), where the tombstone is best effort and runs after the delete.
  2. A day with no entry returns `{ deleted: false }` and writes no tombstone.
  3. XP is not reversed: the tombstone is what stops a rewrite from paying again, not a refund.
  4. The route answers 400 for a missing or invalid `date`, 404 when there is no entry, and 200 `{ deleted: true, date }` otherwise.
  5. The date is validated as a calendar day by the route's `calendarDay` schema before the repo is called.
- **Data:** `journal_entries` (delete), `sync_tombstones` (insert).
- **API and events:** `DELETE /api/journal?date=YYYY-MM-DD`.
- **UI:** `apps/web/app/journal/page.tsx` (the history panel offers the day's actions); the route is the only caller.
- **Repo placement:** `packages/db/src/repos/journal.ts` (`deleteJournalEntry`); `apps/web/src/server/handlers/journal/route.ts` (`DELETE`).
- **Dependencies:** DBE-112 (the tombstone the rewrite reads), `withTransaction` in `packages/db/src/transaction.ts`.
- **Acceptance:**
  - [ ] Deleting a day with no entry answers 404 and writes no tombstone.
  - [ ] Deleting a day that exists answers 200 and leaves one tombstone row.
  - [ ] The earned XP is unchanged after the delete.
- **Test plan:** `packages/db/tests/notes-journal-repo.test.ts`; the route's status codes have no named test.
- **Sources:** `packages/db/src/repos/journal.ts` (read); `apps/web/src/server/handlers/journal/route.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; the date is an ISO day.

### DBE-114 The physio `clear` list and the shared field limits

- **Parent / sub-features:** DBE. Children: DBE-115 and DBE-116.
- **What it does:** A physio save can now empty named fields by listing them in `clear`, and every value is held to one shared range table in core instead of literals inside the repo.
- **Rules and edge cases:**
  1. `clear` is a list of field names from `PHYSIO_FIELDS`: `sleepHours`, `sleepQuality`, `exerciseMinutes`, `exerciseHoursAfterLearning`, `caffeineCutoffHour`, `arousal`, `notes`.
  2. A name outside that list throws `RangeError('unknown field to clear: <field>')` in the repo. A field named in `clear` and also given a value throws `RangeError('<field> cannot be set and cleared in the same save')`.
  3. The route checks the same two rules first: `clear` is `z.enum(PHYSIO_FIELDS)` and a `superRefine` adds the set-and-clear issue, so both answer 400 before the repo runs.
  4. Ranges come from `PHYSIO_LIMITS`: sleep 0 to 24 hours, quality 1 to 5, exercise 0 to 600 minutes, exercise timing 0 to 48 hours, caffeine cutoff 0 to 23, arousal 1 to 10, with the integer flags for quality, minutes, cutoff and arousal. The route applies the same table to its schema, so an out-of-range value answers 400 and never reaches the clamp.
  5. `notes` is capped at `PHYSIO_NOTES_MAX_LENGTH`, which is 1000 characters.
  6. A field not listed in `clear` and not given a value keeps its stored value. `notes` sent as an empty string is stored as null.
  7. A future date is refused by `physioDateError` in core.
- **Data:** `physio_log` (six numeric fields plus `notes`).
- **API and events:** `POST /api/physio` with `{ date?, sleepHours?, ..., notes?, clear?, tzOffset? }`; 201 when created, 200 when updated.
- **UI:** `apps/web/app/physiology/page.tsx` is the screen over `/api/physio`.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`upsertPhysioLog`, the `cleared` set); `packages/core/src/physio.ts` (`PHYSIO_LIMITS`, `PHYSIO_FIELDS`); `apps/web/src/server/handlers/physio/route.ts`.
- **Dependencies:** DBE-115 and DBE-116; `packages/core/src/physio.ts` as the single source for ranges.
- **Acceptance:**
  - [ ] `clear: ["mood"]` answers 400 and writes nothing.
  - [ ] Sending `arousal: 5` with `clear: ["arousal"]` answers 400.
  - [ ] `clear: ["notes"]` sets `notes` to null and leaves the numbers alone.
  - [ ] `sleepHours: 25` answers 400 rather than being clamped.
- **Test plan:** `packages/db/tests/physio-canvas-repo.test.ts` covers the repo; the route's 400 paths have no named test.
- **Sources:** `packages/db/src/repos/physio.ts` (read); `packages/core/src/physio.ts` lines 1 to 60 (read); `apps/web/src/server/handlers/physio/route.ts` (read in full).
- **Baseline:** [x] shipped; folder 41 line 69 still calls the `clear` list a proposal.
- **Arabic and RTL:** none; the fields are numbers and one free-text note.

### DBE-115 `deletePhysioLog` and the DELETE route

- **Parent / sub-features:** DBE. Parent DBE-114. Sibling DBE-116.
- **What it does:** Deletes one day's physio log and records its tombstone, so a restored or synced copy cannot bring the day back.
- **Rules and edge cases:**
  1. The function returns false when the date has no row, and writes no tombstone in that case.
  2. It uses the `pendingTombstone('physio_log', existing.id, Boolean(opts.db))` pattern: the key is `date:<date>` from the live row, and the commit runs only after the delete reported changes.
  3. A caller that passes its own database handle gets no tombstone, the same rule as DBE-102.
  4. The route answers 400 for a missing or invalid `date`, 404 when there is no log, and 200 `{ deleted: true, date }`.
- **Data:** `physio_log` (delete), `sync_tombstones` (insert).
- **API and events:** `DELETE /api/physio?date=YYYY-MM-DD`.
- **UI:** `apps/web/app/physiology/page.tsx`; the route is the only caller.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`deletePhysioLog`); `apps/web/src/server/handlers/physio/route.ts` (`DELETE`).
- **Dependencies:** DBE-102, DBE-114.
- **Acceptance:**
  - [ ] Deleting a day with no log answers 404 and leaves no tombstone.
  - [ ] Deleting a day that exists leaves one tombstone with key `date:<date>`.
- **Test plan:** `packages/db/tests/physio-canvas-repo.test.ts`; no test names the delete or its tombstone.
- **Sources:** `packages/db/src/repos/physio.ts` (read); `apps/web/src/server/handlers/physio/route.ts` (read in full).
- **Baseline:** [x] shipped; folder 41 line 69 still calls it a proposal.
- **Arabic and RTL:** none.

### DBE-116 The physio insight no longer carries caffeine advice text

- **Parent / sub-features:** DBE. Parent DBE-114. Sibling DBE-115.
- **What it does:** `getPhysioInsights` returns `caffeine: { cutoffHour }` instead of the core advice object, so the API no longer ships a coaching sentence about caffeine.
- **Rules and edge cases:**
  1. Core `caffeineCutoffAdvice(bedtimeHour)` still returns `{ cutoffHour, advice }`; the repo keeps only `cutoffHour`. The comment gives the reason: the app does not coach caffeine.
  2. The cutoff is `(bedtimeHour - 8) mod 24`, where 8 is `CAFFEINE_CUTOFF_HOURS_BEFORE_BED`, normalised into 0 to 23.
  3. Core throws `RangeError('bedtimeHour must be an integer 0-23')` for anything else. The route parses `bedtime` with `parseInt` and defaults to 23, so `bedtime=abc` becomes the default and `bedtime=25` throws.
  4. A client that read `caffeine.advice` before this change now reads undefined; the number is unchanged.
- **Data:** reads `physio_log` and the daily review view for the correlation inputs.
- **API and events:** `GET /api/physio?bedtime=23` returns `{ insights: { sleep, exercise, caffeine: { cutoffHour }, arousal } }`.
- **UI:** `apps/web/app/physiology/page.tsx` renders the cutoff hour; no screen renders advice text.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`getPhysioInsights`); `packages/core/src/physio.ts` (`caffeineCutoffAdvice`).
- **Dependencies:** DBE-114.
- **Acceptance:**
  - [ ] The insight object has `cutoffHour` and no `advice`.
  - [ ] `bedtime=22` answers a cutoff of 14.
  - [ ] `bedtime=25` answers an error rather than a clamped number.
- **Test plan:** `packages/db/tests/physio-canvas-repo.test.ts`.
- **Sources:** `packages/db/src/repos/physio.ts` (read); `packages/core/src/physio.ts` lines 157 to 176 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; the field is an hour number.
