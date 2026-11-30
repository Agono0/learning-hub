# 04.61 Error and state detail for offline, backup and history

Per state and per error detail that deepens PGS-030, PGS-032 and PGS-033. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-030, 032 and 033 state the main rules; failure and state detail is not written out.

### PGS-720 [ ] Offline banner timing

- **Parent / sub-features:** deepens PGS-030. Children .1 rules, .2 states, .3 errors.
- **What it does:** The banner appears within 2 seconds of losing the connection and clears within 2 seconds of regaining it, per PGS-030 rule 4.
- **Rules and edge cases:**
  1. The banner appears within 2 seconds of losing the connection and clears within 2 seconds of regaining it, per PGS-030 rule 4.
  2. Detection uses a real request failure, not only navigator.onLine, per rule 7.
  3. A probe request runs every 5 seconds while the banner is shown.
  4. A captive portal response is treated as offline.
  5. Flapping connections show the banner at most once per 10 seconds.
  6. The banner states the queued write count.
  7. The banner is announced politely to screen readers.
  8. Dismissing the banner hides it until the state changes.
- **Data:** none new.
- **API and events:** client probe `HEAD /api/health`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/connectivity.ts` (new).
- **Dependencies:** PGS-030
- **Acceptance:**
  - [ ] Banner within 2 seconds.
  - [ ] Captive portal counts as offline.
  - [ ] Flapping is damped.
- **Test plan:** connectivity tests with a fake network.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-721 [ ] Queued writes

- **Parent / sub-features:** deepens PGS-030. Children .1 rules, .2 states, .3 errors.
- **What it does:** Queued writes show a count in the sync indicator, per PGS-030 rule 3.
- **Rules and edge cases:**
  1. Queued writes show a count in the sync indicator, per PGS-030 rule 3.
  2. Writes replay in order per page.
  3. A failed write is retryable without losing the local edit.
  4. A write failing with a permission error is held and shown with its reason.
  5. A write that conflicts shows the conflict state of the sync surface.
  6. The queue holds up to 5000 writes, then refuses new ones with a message.
  7. The queue survives app restart.
  8. Clearing the queue needs a typed confirm and keeps a text copy.
- **Data:** none new.
- **API and events:** none; local queue.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/write-queue.ts` (new).
- **Dependencies:** PGS-030
- **Acceptance:**
  - [ ] Order is kept per page.
  - [ ] Queue survives restart.
  - [ ] Clear keeps a copy.
- **Test plan:** queue tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-722 [ ] Disabled online only features

- **Parent / sub-features:** deepens PGS-030. Children .1 rules, .2 states, .3 errors.
- **What it does:** A feature that cannot work offline is disabled with a reason, per PGS-030 rule 6.
- **Rules and edge cases:**
  1. A feature that cannot work offline is disabled with a reason, per PGS-030 rule 6.
  2. The reason names the need: network, account or marketplace.
  3. Disabled controls stay focusable and describe the reason.
  4. Features that can queue show a queued state, not disabled.
  5. The list of online only features is a constant.
  6. A test fails if a control calls the network without a disabled state.
  7. Publish, embeds from the web and marketplace are on the list.
  8. The state flips within 2 seconds of connectivity changes.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/online-only.ts` (new).
- **Dependencies:** PGS-030
- **Acceptance:**
  - [ ] Reason is shown.
  - [ ] Controls stay focusable.
  - [ ] Test catches unguarded calls.
- **Test plan:** online only tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-723 [ ] Stale cache labels

- **Parent / sub-features:** deepens PGS-030. Children .1 rules, .2 states, .3 errors.
- **What it does:** Cached content older than 7 days is marked stale offline, per PGS-030 rule 5.
- **Rules and edge cases:**
  1. Cached content older than 7 days is marked stale offline, per PGS-030 rule 5.
  2. A stale page still opens.
  3. The label shows the age in days.
  4. Editing a stale page queues writes as usual.
  5. On reconnect, a stale page refreshes before queued writes replay.
  6. A conflict after replay uses the sync surface rules.
  7. Stale labels clear on refresh.
  8. The 7 day value is a constant labeled a proposal.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/stale.ts` (new).
- **Dependencies:** PGS-030
- **Acceptance:**
  - [ ] 7 days marks stale.
  - [ ] Stale pages open.
  - [ ] Refresh clears label.
- **Test plan:** stale tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-724 [ ] Network blocked CI mode

- **Parent / sub-features:** deepens PGS-030. Children .1 rules, .2 states, .3 errors.
- **What it does:** A CI job runs the core flows with the network blocked, per PGS-030 rule 1.
- **Rules and edge cases:**
  1. A CI job runs the core flows with the network blocked, per PGS-030 rule 1.
  2. Core flows are create page, edit blocks, create database, add rows and open dashboard.
  3. The job fails on any network request that is not on the online only list.
  4. The job reports the first blocked request URL path.
  5. Results are attached to the run as a list of flows with pass or fail.
  6. The job runs on every change to the web app.
  7. Flaky flows are fixed, not retried more than once.
  8. The flow list lives in one file.
- **Data:** none new.
- **API and events:** CI job.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/tests/offline/flows.ts` (new).
- **Dependencies:** PGS-030
- **Acceptance:**
  - [ ] Unlisted request fails the job.
  - [ ] First blocked path is reported.
  - [ ] Flow list is one file.
- **Test plan:** the job itself.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-725 [ ] Dry run report

- **Parent / sub-features:** deepens PGS-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** A dry run lists what would be created, changed or skipped, per PGS-032 rule 1.
- **Rules and edge cases:**
  1. A dry run lists what would be created, changed or skipped, per PGS-032 rule 1.
  2. Counts are exact and per kind: pages, blocks, files, comments.
  3. The report lists up to 100 sample ids per group.
  4. Nothing is written during a dry run.
  5. The report is downloadable as JSON.
  6. A dry run expires in 30 minutes.
  7. Apply is blocked if the target changed since the dry run.
  8. Reports carry the schema version.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/restore/dry-run`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/backup/dry-run.ts` (new).
- **Dependencies:** PGS-032
- **Acceptance:**
  - [ ] Nothing is written.
  - [ ] Changed target blocks apply.
  - [ ] Counts exact.
- **Test plan:** dry run tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-726 [ ] Backup encryption states

- **Parent / sub-features:** deepens PGS-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** A backup is encrypted when a passphrase is set, per PGS-032 rule 3.
- **Rules and edge cases:**
  1. A backup is encrypted when a passphrase is set, per PGS-032 rule 3.
  2. An unencrypted backup warns before saving.
  3. A wrong passphrase on restore shows one generic message.
  4. After 5 wrong tries the restore waits 1 minute.
  5. A lost passphrase cannot be recovered and the dialog says so.
  6. The passphrase is never stored or logged.
  7. Changing the passphrase applies to new backups only.
  8. Encrypted and unencrypted backups are labeled in the list.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/backup/encrypt.ts` (new).
- **Dependencies:** PGS-032
- **Acceptance:**
  - [ ] Unencrypted warns.
  - [ ] Five tries then wait.
  - [ ] Passphrase not logged.
- **Test plan:** encryption tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-727 [ ] Version mismatch

- **Parent / sub-features:** deepens PGS-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** The archive records a schema version, per PGS-032 rule 4.
- **Rules and edge cases:**
  1. The archive records a schema version, per PGS-032 rule 4.
  2. A restore into an older app version is refused and both versions are named.
  3. A restore from an older archive runs migrations in a dry run first.
  4. A failed migration changes nothing.
  5. The refusal offers updating the app.
  6. Unknown block types are listed in the dry run.
  7. Versions are integers compared numerically.
  8. The check runs before any decryption of content.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/backup/version.ts` (new).
- **Dependencies:** PGS-032
- **Acceptance:**
  - [ ] Older app refuses.
  - [ ] Failed migration changes nothing.
  - [ ] Both versions named.
- **Test plan:** version tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-728 [ ] Scheduled backup failure and retention states

- **Parent / sub-features:** deepens PGS-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** Scheduled backups keep 7 daily and 4 weekly copies, per PGS-032 rule 5.
- **Rules and edge cases:**
  1. Scheduled backups keep 7 daily and 4 weekly copies, per PGS-032 rule 5.
  2. A failed backup retries once then reports.
  3. The report names the reason and time.
  4. A skipped run because the app was closed is run at next open.
  5. Retention deletes the oldest beyond the count only after a new one succeeds.
  6. Free space under 500 MB skips the backup with a message.
  7. The schedule time is in the user zone.
  8. The list shows size and age.
- **Data:** none new.
- **API and events:** none; local scheduler.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/backup/schedule.ts` (new).
- **Dependencies:** PGS-032
- **Acceptance:**
  - [ ] Retention runs after success.
  - [ ] Low space skips with message.
  - [ ] Missed run catches up.
- **Test plan:** schedule tests with a fake clock.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-729 [ ] Merge restore into existing workspace

- **Parent / sub-features:** deepens PGS-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** Restore into an existing workspace merges by id and reports duplicates, per PGS-032 rule 7.
- **Rules and edge cases:**
  1. Restore into an existing workspace merges by id and reports duplicates, per PGS-032 rule 7.
  2. An id present in both is skipped by default.
  3. Overwrite is a per run choice and needs typing the count.
  4. A merge never deletes anything in the target.
  5. The Markdown tree is not read, per rule 6.
  6. A failed merge is rolled back as a whole.
  7. The report lists skipped and overwritten ids by count and sample.
  8. Restore is tested only on a throwaway database, per rule 2.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/restore`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/backup/merge.ts` (new).
- **Dependencies:** PGS-032
- **Acceptance:**
  - [ ] No silent overwrite.
  - [ ] Rollback is whole.
  - [ ] Markdown tree ignored.
- **Test plan:** merge tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-730 [ ] Snapshot triggers

- **Parent / sub-features:** deepens PGS-033. Children .1 rules, .2 states, .3 errors.
- **What it does:** Snapshots are taken on idle, on close and hourly, per PGS-033 summary.
- **Rules and edge cases:**
  1. Snapshots are taken on idle, on close and hourly, per PGS-033 summary.
  2. Idle means 60 seconds without edits.
  3. No snapshot is taken when nothing changed since the last one.
  4. A locked page takes none, per rule 5.
  5. Snapshots are deduplicated by block hash, per rule 1.
  6. A close snapshot is taken even if offline.
  7. Hourly snapshots stop while no edits happen.
  8. Intervals are constants labeled proposals.
- **Data:** none new.
- **API and events:** none; job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/history/snapshot.ts` (new).
- **Dependencies:** PGS-033
- **Acceptance:**
  - [ ] No change gives no snapshot.
  - [ ] Locked takes none.
  - [ ] Hash dedup holds.
- **Test plan:** snapshot tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-731 [ ] Retention steps

- **Parent / sub-features:** deepens PGS-033. Children .1 rules, .2 states, .3 errors.
- **What it does:** Retention keeps every snapshot of the last 24 hours, hourly for a week and daily for 30 days, per PGS-033 rule 6.
- **Rules and edge cases:**
  1. Retention keeps every snapshot of the last 24 hours, hourly for a week and daily for 30 days, per PGS-033 rule 6.
  2. Named versions are never pruned.
  3. Pruning runs daily and logs counts.
  4. Snapshots go when the page is purged, per rule 4.
  5. A page restored from trash keeps its snapshots.
  6. Pruning never removes the newest snapshot.
  7. The values are constants labeled proposals.
  8. Pruned counts appear in the usage panel reclaim estimate.
- **Data:** none new.
- **API and events:** none; job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/history/retention.ts` (new).
- **Dependencies:** PGS-033
- **Acceptance:**
  - [ ] Named versions stay.
  - [ ] Newest stays.
  - [ ] Purge removes snapshots.
- **Test plan:** retention tests with a fake clock.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-732 [ ] Restore in place

- **Parent / sub-features:** deepens PGS-033. Children .1 rules, .2 states, .3 errors.
- **What it does:** Restore in place makes a pre restore snapshot first, per PGS-033 rule 2.
- **Rules and edge cases:**
  1. Restore in place makes a pre restore snapshot first, per PGS-033 rule 2.
  2. Restore as copy creates a new page.
  3. A restore is one history entry and is undoable.
  4. A failed restore leaves the page unchanged.
  5. Restoring needs edit rights.
  6. Unknown block types warn before restore, per rule 7.
  7. Comments are not changed by restore.
  8. Restore is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/history/[snapshotId]/restore`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/history/restore.ts` (new).
- **Dependencies:** PGS-033
- **Acceptance:**
  - [ ] Pre restore snapshot exists.
  - [ ] Failure changes nothing.
  - [ ] Unknown types warn.
- **Test plan:** restore tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-733 [ ] Diff view states

- **Parent / sub-features:** deepens PGS-033. Children .1 rules, .2 states, .3 errors.
- **What it does:** The diff highlights added, removed and changed blocks and collapses unchanged runs, per PGS-033 rule 3.
- **Rules and edge cases:**
  1. The diff highlights added, removed and changed blocks and collapses unchanged runs, per PGS-033 rule 3.
  2. Runs of more than 5 unchanged blocks collapse.
  3. A diff of two identical snapshots shows No changes.
  4. A diff over 5000 blocks shows a summary with counts and a load more action.
  5. Moved blocks show as moved, not removed and added.
  6. Diff uses text and symbols, not color alone.
  7. Keyboard navigation moves between changes.
  8. Diff never shows content the viewer cannot read.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/history/diff?from=&to=`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/history/DiffView.tsx` (new).
- **Dependencies:** PGS-033
- **Acceptance:**
  - [ ] Collapse at 5 blocks.
  - [ ] Moves are shown as moves.
  - [ ] Not color alone.
- **Test plan:** diff tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
