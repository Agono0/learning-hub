# 15.5 Export and archive

**Status:** reachable - `apps/web/src/server/handlers/export/route.ts` exists and the import graph reaches it; `packages/core/tests/export-filename-cap.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `6f866e58` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the export side: what an export contains, the two formats, the async job and its link, the readable formats and what they lose, and the restore test that proves an export is usable. The rules sketched in `01-plan-limits-admin-export.md` (EXP-001 to EXP-007, EXP-020, EXP-021) stay there; this file states the mechanism.

Read in the tree before writing:

- `apps/web/src/server/handlers/export/route.ts` is the only export route today: `GET /api/export?deckId=<id>&format=txt|json`, where `txt` is Anki-importable tab-separated text through `formatAnkiTxt` and `json` is the full-fidelity deck through `exportDeckToJSON`, both sent with `Content-Disposition: attachment`.
- `safeFileName` in that route strips everything outside `[\w -]`, trims, collapses spaces and truncates to 60 characters, falling back to `deck`. An Arabic deck name therefore becomes `deck` or loses its words, which is a real defect this file has to fix for export filenames.
- `packages/core/src/curriculum/lhcf/` holds a content format with `parse.ts` and `prompts.ts`, which is the closest thing to a native package format in the tree.
- `packages/db/src/backup.ts` already implements a whole-database backup and restore: `backupAll` dumps every schema table into `{ version, exportedAt, tables }` with `BACKUP_VERSION = 1`, and `restoreAll` validates that envelope with zod, then truncates and reinserts inside one transaction with `PRAGMA defer_foreign_keys`, keeping explicit ids so append-only tables (`revlog`, `xp_events`, `elo_events`) round-trip. That is the envelope this file builds on; it has no manifest, no scope, no readable formats, no job, no expiring link and no user-facing screen.
- No job queue table and no export-job table exists in `packages/db/src/schema.ts`.
- `../research/gap9c-limits-admin-export.md` is docs only; its vendor export claims are comparisons.

### XAR-001 An export states what it contains and what it leaves out

- **Parent / sub-features:** root of 15.5. Children XAR-002 (format), XAR-003 (job). Related EXP-001.
- **What it does:** An export carries a manifest that lists every object type included and every type excluded with a reason, so the archive can be judged without opening it.
- **Rules and edge cases:**
  - 1. The manifest is the first file in the archive and is also readable without extracting the rest.
  - 2. Included types are listed with a row count and a content hash per type, so a restore can compare (XAR-005).
  - 3. Excluded types are listed with a reason: secrets, another member's private pages, hosted files the plan no longer stores, and audit entries about other members.
  - 4. The manifest names the format version and the app version that produced it.
  - 5. A secret is never included in any export, and the manifest says secrets are excluded rather than silently omitting them.
  - 6. Attachments are listed with their size and their hash, so a missing file is detectable.
  - 7. A partial export (one deck, one database) uses the same manifest shape with a scope field, so the two are not confused (EXP-020).
  - 8. The manifest records the workspace id, the requesting member and the time, which the restore needs to attribute content.
  - 9. An export that hits a limit or an error still writes a manifest stating what was not included, rather than producing an archive that looks complete.
  - 10. The manifest is machine-readable and human-readable in one file, so a person can check it in a text editor.
- **Data:** no table; the manifest is generated.
- **API and events:** `GET /api/export/manifest` for a preview (`new`). Events `export.started`, `export.completed`, `export.failed`.
- **UI:** the export dialog shows the same list before the export starts.
- **Repo placement:** core `packages/core/src/export/manifest.ts` (`new`), route `apps/web/src/server/handlers/export/` (exists), tests (`new`).
- **Dependencies:** EXP-001, XAR-002, PRM-005.
- **Acceptance:**
  - [ ] The manifest is the first archive entry and is readable alone.
  - [ ] Every included type has a count and a hash.
  - [ ] Every excluded type has a reason.
  - [ ] A partial export is marked as scoped.
  - [ ] A failed export still writes a manifest naming what is missing.
- **Test plan:** a manifest-first test; a type-coverage test against the schema; a failed-export test; a secret-absence test.
- **Sources:** our design; EXP-001 states the manifest requirement.
- **Baseline:** `[~]` one deck export route and the whole-database `backupAll`/`restoreAll` pair exist; there is no manifest, no scope, no job and no user-facing workspace export.
- **Arabic and RTL:** The manifest is UTF-8 and keeps Arabic text as authored; field names stay ASCII.

### XAR-002 Two formats: a lossless archive and readable files

- **Parent / sub-features:** XAR-001. Children XAR-002.1 (archive), XAR-002.2 (readable), XAR-002.3 (loss statement).
- **What it does:** The export offers a lossless native archive for recovery and readable formats for portability, and each readable format states what it loses.
- **Rules and edge cases:**
  - 1. The archive is a JSON document plus assets in one container, with the format version in the manifest (XAR-001 rule 4).
  - 2. The archive round-trips: importing it into an empty workspace produces the same counts and the same per-type hash (EXP-001, XAR-005).
  - 3. Readable formats are Markdown per page, CSV per database, and PDF per page or per selection, and each is generated from the same source as the archive.
  - 4. The Markdown export maps a block with no Markdown form to a documented fallback, and the fallback is stated in the export's README.
  - 5. CSV is UTF-8 with a byte-order mark so spreadsheets open Arabic correctly, and the encoding is documented in the README (EXP-002).
  - 6. A CSV writes one file per database with a header row, and a cell containing a newline is quoted per RFC 4180.
  - 7. PDF export states that it is a rendering and not a data format, so no one tries to restore from it.
  - 8. The export dialog offers the archive first, because it is the one that can be restored, and the readable formats second.
  - 9. The existing deck export keeps its two formats (`txt` for Anki, `json` for fidelity) and gains the archive as a third option rather than replacing either.
  - 10. A format we do not support is refused with the supported list, never silently replaced by another.
- **Data:** no table.
- **API and events:** `GET /api/export?format=archive|markdown|csv|pdf` (`new` for the workspace scope; the deck route exists).
- **UI:** the export dialog with the format choice and the loss note per format.
- **Repo placement:** core `packages/core/src/export/` (`new`), existing `exportDeckToJSON` and `formatAnkiTxt` in core (`[~]`), tests (`new`).
- **Dependencies:** XAR-001, XAR-005, EXP-002.
- **Acceptance:**
  - [ ] The archive round-trips counts and hashes.
  - [ ] Markdown states its fallback.
  - [ ] CSV carries a BOM and quotes multiline cells.
  - [ ] PDF is labeled as a rendering.
  - [ ] An unsupported format is refused with the list.
- **Test plan:** a round-trip test; a CSV encoding test opened in a spreadsheet-compatible reader; a multiline cell test; a format-refusal test.
- **Sources:** our design; the existing deck export was read in `apps/web/src/server/handlers/export/route.ts`, and its two formats are kept.
- **Baseline:** `[~]` deck-level `txt` and `json` and the whole-database JSON envelope in `backup.ts` exist; the scoped archive and the readable workspace formats do not.
- **Arabic and RTL:** CSV and Markdown carry Arabic as UTF-8 with no reordering; PDF export renders with the correct direction per page language.

### XAR-003 A large export runs as a job with a link that expires

- **Parent / sub-features:** XAR-001. Children XAR-003.1 (job), XAR-003.2 (link), XAR-003.3 (progress).
- **What it does:** A workspace-sized export runs in the background, reports progress, and delivers a download link that expires, with the archive stored only for that window.
- **Rules and edge cases:**
  - 1. A small export (one deck, one database) streams immediately; a workspace export becomes a job.
  - 2. The job writes the archive to hosted storage under a per-export key and records its size and hash.
  - 3. The link is single-purpose and expires after a stated period (`proposal`: 7 days), and the UI shows the expiry.
  - 4. The archive is deleted at expiry by a job, and the deletion is recorded so a support question has an answer.
  - 5. Progress is a phase and a percentage, not a spinner: collecting, writing, hashing, ready.
  - 6. A job that fails leaves a record with the phase it failed in and no partial download link.
  - 7. Only the requesting member and workspace owners can see the link (EXP-005).
  - 8. The export counts against storage while it exists, and the usage screen says so, or the export storage is excluded from the meter and the docs say which (USE-001 rule 6).
  - 9. A second export request while one is running returns the running job rather than starting a duplicate.
  - 10. A cancel stops the job and deletes the partial archive, and the UI states that nothing was delivered.
- **Data:** `export_jobs(id, workspace_id, requested_by, scope, format, phase, percent, storage_key, byte_size, sha256, expires_at, completed_at, failed_reason)` (`new`).
- **API and events:** `POST /api/export/jobs`, `GET /api/export/jobs/:id`, `POST /api/export/jobs/:id/cancel` (`new`). Events `export.started`, `export.completed`, `export.failed`, `export.expired`.
- **UI:** the export screen with phase, percent, expiry and cancel.
- **Repo placement:** core `packages/core/src/export/job.ts` (`new`), a worker job in `apps/worker/src/` (`new`), tests (`new`).
- **Dependencies:** XAR-001, XAR-002, EXP-003, PRM-005.
- **Acceptance:**
  - [ ] A small export streams and a workspace export becomes a job.
  - [ ] The link expires and the archive is deleted at expiry.
  - [ ] A failure leaves no link.
  - [ ] A second request returns the running job.
  - [ ] Cancel deletes the partial archive.
  - [ ] The link is visible only to the requester and owners.
- **Test plan:** a size-threshold test; an expiry test with a fixed clock; a duplicate-request test; a cancel test; a visibility test.
- **Sources:** our design; EXP-003 states the async and expiring-link requirement.
- **Baseline:** `[ ]` no job or storage-backed export exists.
- **Arabic and RTL:** The export screen mirrors; the phase names are translated.

### XAR-004 Filenames keep the user's words, including Arabic

- **Parent / sub-features:** XAR-002. Children XAR-004.1 (name), XAR-004.2 (collisions), XAR-004.3 (headers).
- **What it does:** An exported file is named after the thing it holds, in the user's own language, and two exports with the same name do not overwrite each other.
- **Rules and edge cases:**
  - 1. The current `safeFileName` in `apps/web/src/server/handlers/export/route.ts` keeps only `[\w -]`, so an Arabic deck name is reduced to `deck`; that behavior is a defect and is replaced.
  - 2. The replacement keeps letters and digits in any script, replaces only path separators and control characters, and truncates by characters rather than bytes so a multi-byte name is not cut mid-character.
  - 3. The `Content-Disposition` header carries an ASCII fallback plus the UTF-8 name in the extended parameter, so a browser shows the real name.
  - 4. A name that becomes empty after sanitizing falls back to a type name plus the export date, never to a bare `deck` or `export`.
  - 5. Two exports of the same object get distinct names with a date and a short suffix, and the archive's manifest keeps the internal ids so a person can tell them apart.
  - 6. A name over the length limit is truncated with the extension preserved.
  - 7. A name containing a right-to-left mark or a zero-width joiner keeps it, because removing it would change the rendering of Arabic text.
  - 8. The archive's internal file names are ASCII ids, so extraction on any filesystem works even when display names are Arabic.
  - 9. A test covers Arabic, mixed Arabic and Latin, emoji and a name made only of punctuation.
  - 10. The CSV and PDF exports use the same naming function, so one export is not correct and the other wrong.
- **Data:** no table.
- **API and events:** all export routes.
- **UI:** the download name as the browser shows it.
- **Repo placement:** core `packages/core/src/export/filename.ts` (`new`), replacing the local `safeFileName` in the export route.
- **Dependencies:** XAR-002.
- **Acceptance:**
  - [ ] An Arabic deck name produces an Arabic file name.
  - [ ] The header carries both the ASCII fallback and the UTF-8 name.
  - [ ] A punctuation-only name falls back to type plus date.
  - [ ] Two exports of one object get distinct names.
  - [ ] Truncation never splits a character.
  - [ ] The same function is used by CSV, PDF and archive exports.
- **Test plan:** a name matrix test including Arabic and emoji; a header parsing test; a collision test; a truncation test on a multi-byte name.
- **Sources:** the defect is read directly in `safeFileName` in `apps/web/src/server/handlers/export/route.ts`; the fix is our design.
- **Baseline:** `[~]` a sanitizer exists and strips non-ASCII; it is replaced.
- **Arabic and RTL:** This entry exists because of the Arabic case; the name keeps its own direction and its marks, and the ASCII fallback is only for headers.

### XAR-005 An export is proven by restoring it, not by listing it

- **Parent / sub-features:** XAR-002. Children XAR-005.1 (restore test), XAR-005.2 (compare), XAR-005.3 (newer archive).
- **What it does:** A test restores an export into an empty workspace and compares counts and a content hash per type, so an export that cannot be restored fails the build.
- **Rules and edge cases:**
  - 1. The test runs on a fixture workspace with at least one of every object type the export claims to include.
  - 2. The comparison is per type: row count and a hash over the canonical JSON of that type's rows.
  - 3. A type whose hash cannot be compared (a timestamp that legitimately differs) is listed with the field excluded, and the exclusion is written down.
  - 4. An archive from a newer format version is refused with a clear message, and the refusal names the versions (EXP-006, HIS-051).
  - 5. An archive from an older format version is upgraded on import by a stated step, and the step is tested with a fixture of the old format.
  - 6. The test also restores a scoped export (one deck, one database) into the workspace that produced it and asserts no duplication.
  - 7. A corrupted archive fails with a checksum message naming the file, not with a parse error deep in a library.
  - 8. The restore writes nothing until the manifest and the checksums pass, so a bad archive cannot half-fill a workspace.
  - 9. The test is part of CI on every change to the export code, and a change that breaks a round trip fails the build.
  - 10. The fixture is small enough to run in CI in seconds, and a larger manual run is documented for release checks.
- **Data:** no table; the test uses a fixture.
- **API and events:** import path `POST /api/import` (`new`). Events `import.started`, `import.completed`, `import.failed`.
- **UI:** the import screen states the format version it accepts.
- **Repo placement:** `apps/web/src/server/handlers/import/` (`new`), tests `tests/export-roundtrip.test.ts` (`new`), fixtures (`new`).
- **Dependencies:** XAR-001, XAR-002, EXP-006, HIS-051.
- **Acceptance:**
  - [ ] A fixture workspace round-trips with matching counts and hashes.
  - [ ] A newer archive is refused with both versions named.
  - [ ] An older archive upgrades through a tested step.
  - [ ] A corrupted archive is refused before any write.
  - [ ] A scoped restore does not duplicate.
- **Test plan:** the round-trip test itself; an old-format fixture test; a corruption test by truncating a byte; a scoped-restore test.
- **Sources:** our design; EXP-001 and EXP-006 state the requirement.
- **Baseline:** `[~]` `restoreAll` proves the whole-database envelope round-trips inside one transaction; there is no test comparing per-type counts and hashes, and no scoped restore at all.
- **Arabic and RTL:** The fixture includes Arabic page titles and Arabic card text, so the round trip proves the encoding rather than assuming it.
