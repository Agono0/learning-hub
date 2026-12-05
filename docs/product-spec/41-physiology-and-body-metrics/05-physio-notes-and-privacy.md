# 41.05 Notes and data handling of the physio log

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Boundary: this file owns the free-text column and where the table's rows travel (sync, backup, export). Folder 38 (LSI) does not read notes and owns no privacy contract for this table; neither restates the other.

### PHY-109 Free-text note on a day's log

- **Parent / sub-features:** PHY-101.
- **What it does:** Each day's log can carry one short note, shown truncated in the history table. It is for context such as "exam week" or "ill, skipped review", entered by the person. The text is stored as typed after trimming.
- **Rules and edge cases:**
  - 1. The repo trims the note and stores `null` when the trimmed text is empty (`input.notes?.trim() || null`). A note of only spaces is therefore "no note".
  - 2. Because a null note keeps the existing one (PHY-102), a person cannot blank a note. The web form sends `''`, which becomes null and so changes nothing; a second save with new text replaces the old text.
  - 3. Length limits differ: MCP caps at 1000 characters; the web route's `z.string()` has no limit and the repo has no limit, so a very long note is stored whole. The CLI has no notes flag at all, so a note cannot be set from the terminal.
  - 4. The history table cell uses `max-w-40 truncate`, so most notes show clipped; no tooltip or detail view exists to read the rest.
  - 5. Notes can hold anything a person types, including health details. No code in this table classifies or strips them.
  - 6. Notes are plain text. The page renders them as a React text child, so markup is escaped and not interpreted.
  - 7. A note written in Arabic or mixed script is stored byte-for-byte; the repo applies no normalisation or folding.
- **Data:** `physio_log.notes` text, nullable, no stored limit.
- **API and events:** `notes` on POST and MCP only. No events.
- **UI:** single text input with placeholder "Notes" spanning three columns; history column "notes".
- **Repo placement:** `packages/db/src/repos/physio.ts`, `apps/web/app/physiology/page.tsx`, `apps/mcp/src/tools/lifestyle.ts`.
- **Dependencies:** PHY-102.
- **Acceptance:**
  - [ ] A note of 1001 characters is refused or cut identically on web and MCP, with a message.
  - [ ] A person can clear a note.
  - [ ] An Arabic note round-trips through POST and GET unchanged.
- **Test plan:** repo test of whitespace-only, 1001-character and Arabic notes; UI test of the clipped cell with a full-text view (new).
- **Sources:** `packages/db/src/repos/physio.ts` (read); `apps/web/src/server/handlers/physio/route.ts` (read); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/web/app/physiology/page.tsx` (read); `apps/cli/src/commands/lifestyle.ts` (read, no notes flag).
- **Baseline:** [~] partly: trimmed storage and display exist (`physio.ts`, `page.tsx`); no shared limit, clearing or full view.
- **Arabic and RTL:** the input should use `dir="auto"` so an Arabic note aligns right; today the input has no `dir` attribute set in `page.tsx`. The truncated cell needs logical-property alignment.

### PHY-110 Where physio_log rows travel: device, sync and backup

- **Parent / sub-features:** PHY-101.
- **What it does:** The log is local data. Rows live in the app's own database and move only through the existing backup and sync paths that handle every ordinary table. This entry states what the code shows and what it does not, so the privacy promise written in the product is no stronger than the facts.
- **Rules and edge cases:**
  - 1. `physio_log` is not in `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts` (that set holds `sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions`), so it is exported in a backup and merged on restore like any other table.
  - 2. Sync merges on the natural key `date:<date>` from `computeRecordNaturalKey`. Two devices with different values for the same date resolve through the generic merge; which value wins is the generic rule and not a per-field rule, and this entry has not verified whether it is applied per field or per row.
  - 3. Nothing in the repo or routes sends rows to another person, a group or a leaderboard. No route outside `/api/physio`, the MCP tool and the CLI command reads the table, and `/api/insights` reads only three of its columns.
  - 4. Whether rows are covered by the encrypted-sync or vault options in folder 27 is not established from the files read; it is `unknown` and must be checked before any statement of encryption is made.
  - 5. No retention rule exists: rows are kept without limit and no purge or "delete my body data" action exists (PHY-113).
  - 6. The MCP tool returns recent rows to whatever client is connected to the MCP server, so connecting an assistant exposes sleep, exercise, arousal and notes to that client.
  - 7. No row is marked as medical data; the product should keep that stance and avoid collecting diagnoses.
- **Data:** none new. Proposed (`proposal`): a settings switch "Include body metrics in backups and sync" defaulting on, to match today's behavior.
- **API and events:** backup export and merge in `backup.ts` and `sync.ts`; `physio_log` MCP tool reads.
- **UI:** none today. A line near the form stating that the numbers stay on the device and travel only through the person's own backup and sync is `new`.
- **Repo placement:** `packages/db/src/backup.ts` (`DEVICE_LOCAL_TABLES`, `KNOWN_TABLES`), `packages/db/src/sync.ts`, `apps/mcp/src/tools/lifestyle.ts`.
- **Dependencies:** PHY-101; folder 27 for encryption; folder 12 for sync.
- **Acceptance:**
  - [ ] A backup export contains the `physio_log` rows and a restore reproduces them.
  - [ ] The encryption status of this table is verified and written into the privacy line.
  - [ ] No route outside the owner's session returns a row.
- **Test plan:** backup round-trip test with two rows; sync merge test with conflicting same-date rows; a route inventory test listing readers of the table.
- **Sources:** `packages/db/src/backup.ts` (read, `DEVICE_LOCAL_TABLES`); `packages/db/src/sync.ts` (read, case `physio_log`); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/web/src/server/handlers/insights/route.ts` (read).
- **Baseline:** [~] partly: ordinary backup and sync coverage follows from the table lists in `backup.ts` and `sync.ts` (not run); privacy line, encryption check and per-field merge are not built.
- **Arabic and RTL:** no direction-specific behavior; the privacy line needs an Arabic translation.
