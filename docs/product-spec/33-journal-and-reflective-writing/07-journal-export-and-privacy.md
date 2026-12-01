# 33.07 Journal export, backup, sync and removal

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix JRA. Grounded in `packages/db/src/backup.ts`, `packages/db/src/sync.ts`, `packages/db/src/repos/journal.ts`, `apps/mcp/src/tools/lifestyle.ts` and `apps/cli/src/commands/lifestyle.ts`. The planned deletion and export features for reflection records are owned by PLN-253 and PLN-257 in `../19-study-planning/16-session-review-and-journal.md`, by AMB-906 in `../08-ambient-focus/08-session-records-and-stats.md`, and by JRN-002 in `../13-settings-i18n/76-journal-settings-depth.md`. This file records where the shipped code stands against them. The search and AI exposure of worry text is in `05-expressive-writing-and-worry-dump.md`.

### JRA-701 No way to delete a journal entry

- **Parent / sub-features:** area 33. Siblings JRA-702, JRA-703, JRA-704.
- **What it does:** AS-BUILT: a journal entry cannot be deleted or cleared as a whole from any surface. This differs from PLN-253 rule 5 (an entry can be deleted at any time, immediately) and PLN-257 rule 3 (deleting all reflection records is one action). The divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. `packages/db/src/repos/journal.ts` exports list, get, search, upsert and insight functions. It has no delete function.
  - 2. The route file `apps/web/src/server/handlers/journal/route.ts` exports `GET` and `POST` only. There is no `DELETE` or `PATCH`.
  - 3. The MCP tools are `journal_write` and `journal_search`. The CLI has `journal write` and `journal show`. None removes an entry.
  - 4. A person can empty each text field by saving blanks, but the web route refuses a save with no mood and no text, so the last field cannot be cleared that way. A row with a mood only can be left behind.
  - 5. The stored AI insight cannot be cleared from the page at all, since no route writes `null` to it.
  - 6. The only delete in the repository's tests is a table wipe in the test setup of `packages/db/tests/notes-journal-repo.test.ts`.
  - 7. A backup restore replaces the whole table (JRA-703), which is the only shipped path I found that removes entries.
- **Data:** none.
- **API and events:** none for deletion.
- **UI:** no delete or clear control in any journal view at the docs head. The history tab that exists only on `main` also has none.
- **Repo placement:** `packages/db/src/repos/journal.ts`, `apps/web/src/server/handlers/journal/route.ts`, `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`.
- **Dependencies:** PLN-253, PLN-257, JRA-201.
- **Acceptance:**
  - [ ] A person can delete one day's entry and the insight with it.
  - [ ] Deleting a day writes a sync tombstone so another device does not restore it.
  - [ ] Deleting does not change XP already earned.
- **Test plan:** repo test for delete, handler test for `DELETE /api/journal?date=`, a sync test that a tombstone beats an older row.
- **Sources:** `packages/db/src/repos/journal.ts` (verified), `apps/web/src/server/handlers/journal/route.ts` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified), `apps/cli/src/commands/lifestyle.ts` (verified), `../19-study-planning/16-session-review-and-journal.md` (verified).
- **Baseline:** `[ ]` not built: no delete exists in `packages/db/src/repos/journal.ts`.
- **Arabic and RTL:** no direction-specific behavior; the confirmation copy needs catalog entries.

### JRA-702 How a journal day merges when two devices wrote it

- **Parent / sub-features:** JRA-701, JRA-201.
- **What it does:** Sync matches journal rows across devices by their date. When both devices have the date, one whole row replaces the other, chosen by a timestamp that the table does not keep up to date.
- **Rules and edge cases:**
  - 1. `computeRecordNaturalKey` in `packages/db/src/sync.ts` returns `date:<date>:type:<type>` for `journal_entries`. The table has no `type` column, so the key ends in an empty `type:` and in effect is the date.
  - 2. The generic mutable-row merge compares `rowTimestamp` of the incoming and local rows and overwrites the local row when the incoming one is later. `rowTimestamp` falls back through `updated_at` and several other columns to `created_at`, and `journal_entries` only has `created_at`.
  - 3. Edits do not change `created_at`, so the comparison is about who first created the date, not who last edited it. A late edit on the device that created the date first loses to the other device's earlier-typed but later-created row.
  - 4. The overwrite replaces all non-id columns, so small wins from one device and a worry dump from the other do not combine.
  - 5. Without a delete path (JRA-701) there are no journal tombstones to carry.
  - 6. Insight text and the typed fields travel together, so an insight generated from old text can arrive with newer text.
- **Data:** `sync_tombstones` is unused for this table today; adding `updated_at` needs migration 040 or later.
- **API and events:** the sync routes and `packages/db/src/sync.ts`.
- **UI:** none; conflicts are silent.
- **Repo placement:** `packages/db/src/sync.ts` (`computeRecordNaturalKey`, `rowTimestamp`), `packages/db/src/schema.ts`.
- **Dependencies:** JRA-101, JRA-701, DISC-392.
- **Acceptance:**
  - [ ] An edit made later on one device wins over an earlier edit on another.
  - [ ] Two devices that wrote different fields of one date keep both fields, or the person is told which version was kept.
  - [ ] The natural key has no dangling `type:` segment.
- **Test plan:** a sync test with two databases that create the same date at different times and edit in the opposite order; a key test for `journal_entries`.
- **Sources:** `packages/db/src/sync.ts` (verified, `computeRecordNaturalKey`, `rowTimestamp`, the mutable-row merge near the `incTs` comparison), `packages/db/src/schema.ts` (verified).
- **Baseline:** `[~]` sync carries journal rows and de-duplicates by date; recency is by creation time only: `packages/db/src/sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### JRA-703 Backup and restore of journal text

- **Parent / sub-features:** JRA-701, JRA-702.
- **What it does:** The whole-database backup writes every journal row, including the worry dump and the insight, into one plain JSON file. A restore truncates the table and reinserts the file's rows.
- **Rules and edge cases:**
  - 1. `backupAll` dumps every schema table with `SELECT *`. `journal_entries` is not in `DEVICE_LOCAL_TABLES`, which holds only `sync_configs`, `focus_bridge`, `online_identity` and `push_subscriptions`. Journal text is therefore in every backup and every sync snapshot.
  - 2. The file is readable text with no encryption, and the journal gets no special handling, unlike the AI key which is blanked out of `user_settings`.
  - 3. `restoreAll` validates the envelope with zod and then truncates and reinserts inside one transaction, so a restore replaces today's entries with the file's, and a day written after the backup is lost.
  - 4. Rows are inserted with their saved ids, so the id of a journal row survives a restore.
  - 5. A backup taken after a person sets up the future journal lock (NTE-005 in `../13-settings-i18n/42-notes-journal-settings.md`) would still contain the text, since nothing in `backup.ts` knows about the lock.
  - 6. The export is all or nothing. There is no option to leave the journal out of a backup, and JRN-002 rule 3 plans an explicit checkbox that defaults to off.
- **Data:** none new.
- **API and events:** backup and restore routes that call `backupAll` and `restoreAll`.
- **UI:** the data management screen, owned by the settings lane.
- **Repo placement:** `packages/db/src/backup.ts`.
- **Dependencies:** JRA-702, JRN-002, NTE-005, the at-rest protection entries in `../27-encryption-private-vault/`.
- **Acceptance:**
  - [ ] A backup can be made without the journal.
  - [ ] A restore tells the person how many journal days it will replace before it runs.
  - [ ] A backup file that includes journal text is labeled as containing private writing.
- **Test plan:** a backup test that asserts the presence of journal rows and a test for the exclusion option; a restore test with a day newer than the file.
- **Sources:** `packages/db/src/backup.ts` (verified), `../13-settings-i18n/76-journal-settings-depth.md` (verified), `../13-settings-i18n/42-notes-journal-settings.md` (verified).
- **Baseline:** `[x]` backup and restore carry journal rows: `packages/db/src/backup.ts`. `[ ]` no exclusion option and no label.
- **Arabic and RTL:** JSON preserves Unicode text, including Arabic, exactly. The file has no direction handling because it is data.

### JRA-704 Reading entries from the terminal and from MCP clients

- **Parent / sub-features:** JRA-703, JRA-202.
- **What it does:** The CLI prints entries as text and the MCP tool returns them as JSON, which makes them the only bulk readouts that exist.
- **Rules and edge cases:**
  - 1. `journal show` with no argument prints today's UTC entry. `journal show <date>` prints that date. `journal show week` prints entries from seven days ago to today, which is up to eight dates.
  - 2. The output lists wins, gratitude, worry dump and, for a single day, the insight. Mood prints as a number, with no label.
  - 3. A day with only an insight prints the heading and the insight line and no mood text, which reads as an empty day.
  - 4. The `show week` range is built from UTC dates, so for a UTC+2 user the last local evening may be missing.
  - 5. `journal_search` takes a query of at least one character and an optional date range, and returns `count` and full rows. A client that connects to the MCP server can read every worry dump.
  - 6. The MCP server has no notion of the journal lock or the privacy settings planned in JRN-002 and NTE-005.
  - 7. Neither surface writes to a file, so a person cannot save a range of entries as text without the terminal redirect.
- **Data:** none.
- **API and events:** CLI commands `journal show` and `journal write`; MCP tools `journal_search` and `journal_write`.
- **UI:** terminal output; MCP client output.
- **Repo placement:** `apps/cli/src/commands/lifestyle.ts` (`journalCommand`), `apps/mcp/src/tools/lifestyle.ts`.
- **Dependencies:** JRA-202, JRN-002, PLN-257.
- **Acceptance:**
  - [ ] `journal show week` covers the last seven local days exactly.
  - [ ] The CLI prints the mood label next to the number.
  - [ ] The MCP search honors the journal's privacy setting once one exists.
- **Test plan:** a CLI test with a fixed clock near local midnight; an MCP tool test for result shape.
- **Sources:** `apps/cli/src/commands/lifestyle.ts` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified).
- **Baseline:** `[x]` terminal and MCP readouts ship: `apps/cli/src/commands/lifestyle.ts`; `journal show` and `journal show week` now use the local day and exactly seven local days; MCP `journal_search` returns nothing while journal search is off (migration 332). `[ ]` the CLI still prints no mood label and `journal write` still defaults to the UTC day.
- **Arabic and RTL:** a terminal prints Arabic in logical order, and many terminals shape it poorly. The CLI adds no direction marks around Arabic text.
