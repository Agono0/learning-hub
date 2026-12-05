# 12.17 Recovery and integrity

**Status:** reachable - `apps/web/app/api/recovery/deletions/route.ts` exists and the import graph reaches it; `packages/core/tests/designer-date.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/index.ts` (fresh databases built from `schema.ts`, then versioned migrations), `packages/db/src/migrations/runner.ts` (one transaction per run, `schema_migrations`) and HIS-046 (integrity checks and repair) and HIS-131 (a migration that fails). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A local-first app holds the only copy of a learner's work for as long as it is offline. These entries state what the app does when that copy is damaged, when a sync produced a state nobody expected, and how a learner gets back to work without a support ticket.

### HIS-230 Detecting a damaged database

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-230.1 to HIS-230.3
- **What it does:** States the checks that run at startup and on demand, and what each one can and cannot prove.
- **Rules and edge cases:**
  1. At startup the app runs a quick integrity check and reads the schema version; both are cheap and run on every open.
  2. A full integrity check runs on demand from diagnostics and after any crash during a write, never on every open, because it reads the whole file.
  3. A failed quick check moves the app to the recovery screen (HIS-231) instead of opening the database for writing.
  4. A foreign-key check is part of the full check, and a violation is reported with the table pair, not repaired silently.
  5. An orphaned row (a review whose card is gone, a comment whose page is gone) is reported as a count per kind, not as a failure, because it may be a legitimate leftover.
  6. A check never modifies data. Repair is a separate action with its own confirmation (HIS-233).
  7. Results are recorded in diagnostics with counts and a timestamp, capped at 20 runs.
  8. A check that cannot complete because the file is locked reports that, not a failure.
  9. A test corrupts a fixture file and asserts the quick check fails and the full check names the table.
  10. Nothing in this entry claims the check proves the data is correct; it proves the file is structurally sound.
- **Data:** local `integrity_runs` (at, kind, ok, violations json), capped at 20.
- **API and events:** startup check in `packages/db/src/index.ts`; diagnostics action.
- **UI:** diagnostics with the last run and a "check now" action.
- **Repo placement:** `packages/db/src/index.ts`, diagnostics view.
- **Dependencies:** HIS-046, HIS-130, HIS-131.
- **Acceptance:**
  - [ ] A corrupted fixture fails the quick check and the full check names the table.
  - [ ] A locked file reports a lock, not a failure.
  - [ ] No check modifies data, asserted by a file hash.
  - [ ] Orphan counts are reported per kind.
- **Test plan:** corruption tests with fixture files; a hash comparison test.
- **Sources:** none external.
- **Baseline:** [~] The app opens a database and runs migrations, backup files carry checksums (`packages/db/src/backup-checksum.ts`, HIS-055), and `packages/db/src/sync-status.ts` maps an integrity or checksum failure to `integrity_failed`. Diagnostics surfaces exist in `apps/web/src/components/SyncDiagnosticsPanel.tsx` and `apps/web/src/components/settings/DiagnosticsSection.tsx`. What is absent is a database integrity check: nothing runs `PRAGMA integrity_check` anywhere under `packages/db/src`, and there is no diagnostics record table, so a result cannot be kept.
- **Arabic and RTL:** Diagnostics labels are localized; counts use locale digits and table names stay in Latin where shown.

### HIS-231 The recovery screen

- **Parent / sub-features:** parent HIS-230, children HIS-231.1 to HIS-231.3
- **What it does:** States what a learner sees when the database cannot be opened safely, and the three routes out.
- **Rules and edge cases:**
  1. The screen states the problem in one sentence, the last good state it knows about, and three actions: try again, export what is readable, start fresh.
  2. Try again reruns the check once; a second failure does not retry automatically.
  3. Export what is readable uses a minimal read path that opens the file read-only and writes notes and decks as text and JSON, skipping unreadable tables, and states what it skipped.
  4. Start fresh renames the damaged file with a timestamp and creates a new database; the file is never deleted (HIS-131).
  5. The screen never offers a "repair" that guesses, and never offers to sync, because syncing a damaged state can propagate damage.
  6. A sync in progress when damage is detected is stopped, and the remote side is told nothing, because the remote state is the safe copy.
  7. The screen is reachable from diagnostics at any time, not only on failure, so a learner can export before a risky action.
  8. Nothing on the screen is dismissible into the app.
  9. A test opens a deliberately corrupted file and asserts the export path writes the readable tables and names the skipped ones.
  10. A test asserts start fresh leaves the original file on disk.
- **Data:** no new table.
- **API and events:** recovery paths in the startup module.
- **UI:** one screen, three actions, one sentence.
- **Repo placement:** startup module, recovery view.
- **Dependencies:** HIS-230, HIS-131, HIS-136.
- **Acceptance:**
  - [ ] Export from a corrupted file writes readable tables and names skipped ones.
  - [ ] Start fresh leaves the original file.
  - [ ] No repair-by-guessing action exists.
  - [ ] Sync stops on damage detection.
- **Test plan:** corruption tests with fixtures; a file existence assertion after start fresh.
- **Sources:** none external.
- **Baseline:** [~] No dedicated recovery screen, but parts of one exist: `apps/web/app/api/recovery/deletions/route.ts` serves the deletion log, and the diagnostics section is a settings surface. Nothing puts a restore-from-diagnostics action in front of a user.
- **Arabic and RTL:** The screen is one localized paragraph and three labelled actions; the file path is shown in an LTR span.

### HIS-232 Resyncing a device from scratch

- **Parent / sub-features:** parent HIS-230, children HIS-232.1 to HIS-232.3
- **What it does:** States what a full resync does, since it is the action people reach for when local state is suspect and it can lose work if it is wrong.
- **Rules and edge cases:**
  1. A full resync clears local synced state for the chosen workspaces and rebuilds it from the remote, keeping the learner's own unsent drafts only if they confirm.
  2. It is offered only when the device is online and the remote reports a consistent state; otherwise it is refused with the reason.
  3. Before clearing, the app writes a local recovery snapshot (HIS-070) so the previous state is recoverable for the retention window.
  4. The resync states how many pages and comments it will fetch and asks for confirmation with those counts.
  5. A resync never deletes the learner's own local-only objects: private notes, drafts they kept, and their personal activity list.
  6. A resync is resumable per page and reports progress (HIS-175 pattern).
  7. Review rows are never cleared by a resync, because they exist only locally and remotely in the union model; clearing them would lose reviews (HIS-191).
  8. A failed resync leaves the recovery snapshot in place and the local state cleared, with an action to restore the snapshot.
  9. The resync is recorded in diagnostics with counts and duration.
  10. A test asserts review rows survive a resync and that a snapshot exists afterwards.
- **Data:** no new table; uses the recovery snapshot from HIS-070.
- **API and events:** resync job; diagnostics record.
- **UI:** resync action in diagnostics with the counts and the snapshot note.
- **Repo placement:** sync module, diagnostics view.
- **Dependencies:** HIS-230, HIS-070, HIS-175, HIS-191.
- **Acceptance:**
  - [ ] Review rows survive a resync, asserted on counts.
  - [ ] A snapshot exists after a resync.
  - [ ] A failed resync can restore the snapshot.
  - [ ] Resync is refused when the remote is not consistent.
- **Test plan:** integration tests with a two-device fixture; a failure and restore test.
- **Sources:** none external.
- **Baseline:** [~] A recovery snapshot entry exists in outline (HIS-070). [ ] No resync path.
- **Arabic and RTL:** Counts use locale digits; the confirmation sentence names the workspace with `dir="auto"`.

### HIS-233 Repairing what can be repaired

- **Parent / sub-features:** parent HIS-230, children HIS-233.1 to HIS-233.3
- **What it does:** States the small set of repairs the app will perform automatically, and refuses everything else, because a repair that guesses is worse than a clear failure.
- **Rules and edge cases:**
  1. Repairable automatically: a missing index (recreate), a stale cache row (delete), an orphaned review whose card was purged (delete, counted), an orphaned comment whose page was purged (delete, counted).
  2. Not repairable: a violated foreign key between live tables, a schema version higher than the app knows (HIS-134), a corrupt page in the file itself.
  3. A repair runs only after the full check, only with confirmation, and writes a snapshot first (HIS-070).
  4. Each repair writes a record with what was removed and why, so the count is answerable later.
  5. A repair never invents content: no reconstructed text, no guessed timestamps, no placeholder rows.
  6. A repair that would remove more than 100 rows (proposal) asks a second time with the count.
  7. After a repair the app runs the check again and reports the result; a still-failing check returns to the recovery screen.
  8. Repairs are recorded in diagnostics alongside the check that justified them.
  9. A test creates each repairable condition and asserts the repair fixes it and records the count.
  10. A test asserts each non-repairable condition is refused with its own reason.
- **Data:** local `repair_runs` (at, kind, removed, reason).
- **API and events:** repair action in diagnostics.
- **UI:** repair list with counts and a confirmation.
- **Repo placement:** recovery module, diagnostics view.
- **Dependencies:** HIS-230, HIS-232, HIS-134, HIS-070.
- **Acceptance:**
  - [ ] Each repairable condition is fixed and counted in a test.
  - [ ] Each non-repairable condition is refused with its reason.
  - [ ] A repair writes a snapshot first.
  - [ ] A second confirmation appears over the row threshold.
- **Test plan:** fixture tests per condition; a snapshot assertion.
- **Sources:** none external. The 100 row threshold is a proposal.
- **Arabic and RTL:** The repair list is plain rows; counts use locale digits and reasons are localized.
- **Baseline:** [ ] No database integrity check and no database repair path exist. `packages/core/src/comments/repair.ts` repairs comment anchors, which is a different thing, and `packages/core/src/blocks/date.ts` carries a date repair helper. Nothing verifies or rebuilds the database itself.

### HIS-234 When two devices disagree about a page

- **Parent / sub-features:** parent HIS-230, children HIS-234.1 to HIS-234.3
- **What it does:** States how the app detects that two devices hold different content for the same page version, which should be impossible and is therefore worth catching loudly.
- **Rules and edge cases:**
  1. Each device stores a content hash per page per version. A sync exchange compares hashes for the same version.
  2. A mismatch on the same version is recorded as `divergent-version` with both hashes, and the page is marked for review in diagnostics.
  3. The app does not pick a winner automatically. It keeps both copies: the local one stays current and the remote one is stored as a shadow copy for the learner to compare.
  4. The compare view shows the two versions side by side with a restore action for each block, following the conflict rules (HIS-040).
  5. A divergence is reported once per page per sync, not once per block.
  6. The page's history records a `divergence-detected` entry so the timeline explains the interruption.
  7. A divergence that repeats on the same page after a resolution is escalated in diagnostics as a probable defect, with the page id and version.
  8. A test forces a divergent version and asserts the shadow copy exists and the page is marked.
  9. A test asserts no automatic winner is chosen, by comparing both copies after the sync.
  10. Nothing in this entry is a merge rule; it is a detection and containment rule.
- **Data:** `page_divergences` (page_id, version, local_hash, remote_hash, detected_at, resolved_at); shadow copy storage.
- **API and events:** detection in the sync exchange; event `divergence.detected`.
- **UI:** diagnostics entry; compare view with per-block restore.
- **Repo placement:** sync module, history writer, compare view.
- **Dependencies:** HIS-230, HIS-040, HIS-046, HIS-141.
- **Acceptance:**
  - [ ] A forced divergence produces a shadow copy and a diagnostics entry.
  - [ ] No automatic winner is chosen, asserted by comparing copies.
  - [ ] One entry per page per sync, not per block.
  - [ ] A repeated divergence is escalated.
- **Test plan:** forced divergence tests with two fixtures; a repeat escalation test.
- **Sources:** none external.
- **Baseline:** [ ] Sync merges whole snapshots with no version hash comparison.
- **Arabic and RTL:** The compare view stacks two blocks each `dir="auto"`; the diagnostics entry is one localized sentence with the page title.

### HIS-235 What a learner is told about data safety

- **Parent / sub-features:** parent HIS-230, children HIS-235.1 to HIS-235.3
- **What it does:** States the one page that answers "is my work safe", because a learner who does not know the answer makes worse decisions with the app.
- **Rules and edge cases:**
  1. The page states, in plain words: where data lives (this device, and the remote when signed in), what is synced, what is not (private notes' sync scope, drafts, caches), and when the last successful sync was.
  2. It states what a backup contains and how to take one (HIS-050, HIS-182), with a one-click action.
  3. It states what happens if the device is lost: what is recoverable from the remote, and what is lost (unsent drafts, local-only objects that never synced).
  4. It states the recovery options (HIS-231, HIS-232, HIS-233) in one line each, without jargon.
  5. It never claims a guarantee the app does not provide: no "end-to-end encrypted" claim unless the transport actually is, and no "never lost" claim at all.
  6. It shows the last three sync outcomes with times, so the claim is checkable.
  7. It is reachable from settings and from the recovery screen.
  8. A test asserts each claim on the page maps to a rule id in the spec, so a claim cannot drift from behavior.
  9. A test asserts no sentence contains an absolute safety word, checked against a small list.
  10. The page is written in the second person and fits one screen at default text size in both locales.
- **Data:** no new table.
- **API and events:** read-only; last sync outcomes from the sync record.
- **UI:** one page, reachable from settings and recovery.
- **Repo placement:** settings view and recovery view.
- **Dependencies:** HIS-050, HIS-182, HIS-231, HIS-232, HIS-046.
- **Acceptance:**
  - [ ] Every claim maps to a rule id in a test.
  - [ ] No absolute safety word appears, checked by a text test.
  - [ ] The last three sync outcomes are shown with times.
  - [ ] The page fits one screen at default size in both locales.
- **Test plan:** claim mapping test; a text scan test; a layout check in both locales.
- **Sources:** none external.
- **Baseline:** [ ] No such page exists.
- **Arabic and RTL:** The page is written in Arabic for `ar` as its own text; the layout is one column and the sync outcome rows use locale time formats.
