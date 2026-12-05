# 12.31 Recovering from a damaged local database

**Status:** reachable - `packages/core/src/diagnostics/bundle.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `packages/db/src/migrations/runner.ts` (`runMigrations` at :119, `assertMigrationOrder` at :99, idempotent steps, `schema_migrations`, one transaction, `MigrationReport`), the open path in `packages/db/src/index.ts` (`ensureSchema` at :215, which calls `runMigrations` at :217 on every open), `packages/db/src/sync.ts` (`mergeBackup` at :725, the import path a backup travels back through), the backup subsystem (`backup.ts` `backupAll` at :213 and `assertBackupChecksum` at :71, `backup-checksum.ts` `computeBackupChecksum` at :51 and `verifyBackupChecksum` at :57, `backup-rotation.ts` `planBackupRotation` at :45), the diagnostics bundle (`packages/core/src/diagnostics/bundle.ts` `buildDiagnosticsBundle` at :65), HIS-070 (local recovery snapshots), HIS-071 (snapshot scope is stated), HIS-130 (migration guarantees), HIS-131 (a migration that fails). No `integrity_check` or `quick_check` appears anywhere in `packages` or `apps`, and no free-disk check (`statfs` or equivalent) appears either. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A local database can be damaged by a full disk, a killed process or a power loss. The app then either opens with an error or, worse, opens with missing rows. Nothing states how damage is detected, what can be rebuilt from the server and what is genuinely lost. These entries state that path.

### HIS-370 Detecting a damaged local database

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-370.1 to HIS-370.3
- **What it does:** Runs a bounded integrity check at startup and on demand, and classifies the result as healthy, recoverable or unusable.
- **Rules and edge cases:**
  1. The startup check runs the database's own integrity check and reads `schema_migrations`.
  2. A failed check that still allows reads is classified recoverable; a failed open is classified unusable.
  3. The check is bounded in time and never blocks the first screen for more than 2 seconds (proposal).
  4. A check that times out is reported as unknown, not as healthy.
  5. A healthy result writes nothing and shows nothing.
  6. The last check result and its time are kept for the diagnostic block (HIS-375).
  7. A test asserts the three classifications and that a timeout is unknown.
- **Data:** local `integrity_checks` (at, result, detail); nothing server-side.
- **API and events:** local only.
- **UI:** no surface on a healthy result; a banner on the other two.
- **Repo placement:** `packages/core/src/recovery/check.ts` (new); `packages/db/src/index.ts`.
- **Dependencies:** HIS-070, HIS-130, HIS-375.
- **Acceptance:**
  - [ ] Three classifications exist.
  - [ ] A timeout is unknown, not healthy.
  - [ ] The first screen is not blocked past 2 seconds.
  - [ ] A healthy result shows nothing.
- **Test plan:** unit tests with a seeded damaged file; a timeout test; a startup-time test.
- **Sources:** none external; the 2-second bound is our proposal.
- **Baseline:** [~] Migrations run on every open and report a result: `ensureSchema` (`packages/db/src/index.ts:215`) calls `runMigrations` (`packages/db/src/migrations/runner.ts:119`) and the report comes back, but nothing runs `PRAGMA integrity_check` or `quick_check`, and neither string appears in `packages` or `apps`, so there is no classification and no bounded check.
- **Arabic and RTL:** Banner copy is Arabic-ready; nothing else is direction-specific.

### HIS-371 What can be rebuilt from the server

- **Parent / sub-features:** parent HIS-370, children HIS-371.1 to HIS-371.2
- **What it does:** States, per data kind, whether it can be rebuilt from the server, rebuilt from a snapshot, or is lost.
- **Rules and edge cases:**
  1. Synced content (pages, decks, comments) is rebuildable from the server when the account is online.
  2. Queued changes not yet sent are rebuildable only from the local snapshot (HIS-070).
  3. Local-only data (drafts, fetch state, measurements) is lost unless a snapshot holds it.
  4. A record of what was lost is written before any rebuild starts, so the member can be told a number.
  5. Rebuild is one way: local content that never reached the server is not uploaded after a rebuild.
  6. A test asserts the three-way classification and that local-only data is not uploaded.
- **Data:** local rebuild manifest; nothing server-side.
- **API and events:** local only.
- **UI:** the recovery screen lists the three groups with counts.
- **Repo placement:** `packages/core/src/recovery/scope.ts` (new).
- **Dependencies:** HIS-370, HIS-070, HIS-034.
- **Acceptance:**
  - [ ] Synced content is classified rebuildable.
  - [ ] Queued changes depend on the snapshot.
  - [ ] Local-only data is classified lost without a snapshot.
  - [ ] Nothing local is uploaded after a rebuild.
- **Test plan:** unit tests per kind; a no-upload test; a manifest test.
- **Sources:** none external.
- **Baseline:** [ ] No classification exists, and no integrity check exists to classify: `integrity_check` and `quick_check` appear nowhere in `packages` or `apps`, so damage is met at the point of failure rather than detected. The import path a rebuild would travel does exist: `mergeBackup` (`packages/db/src/sync.ts:725`).
- **Arabic and RTL:** Group labels are Arabic-ready with Western digits for counts.

### HIS-372 The recovery path

- **Parent / sub-features:** parent HIS-370, children HIS-372.1 to HIS-372.2
- **What it does:** Gives one recovery action with a stated order: snapshot first, then server rebuild, then a fresh database.
- **Rules and edge cases:**
  1. The order is: restore the newest usable snapshot, then rebuild from the server, then start empty.
  2. Each step is attempted only if the previous one left the database unhealthy.
  3. The member sees which step is running and can stop after the first step.
  4. A stopped recovery leaves a usable database and a stated state.
  5. Recovery never deletes the damaged file; it is renamed and kept for 7 days (proposal).
  6. The whole path is logged locally with times and outcomes.
  7. A test asserts the step order and that the damaged file is kept.
- **Data:** local recovery log; damaged file kept as a renamed copy.
- **API and events:** local only.
- **UI:** a recovery screen with the step list and a stop action after step one.
- **Repo placement:** `packages/core/src/recovery/path.ts` (new).
- **Dependencies:** HIS-371, HIS-070, HIS-131.
- **Acceptance:**
  - [ ] Steps run in the stated order.
  - [ ] A stop leaves a usable database and a stated state.
  - [ ] The damaged file is kept for 7 days.
  - [ ] The path is logged.
- **Test plan:** unit tests per step with seeded failures; a stop test; a file-retention test.
- **Sources:** none external; the 7-day keep is our proposal.
- **Baseline:** [~] The pieces of a staged path exist and nothing stages them: `backupAll` (`packages/db/src/backup.ts:213`) writes a backup, `computeBackupChecksum` (`packages/db/src/backup-checksum.ts:51`) and `verifyBackupChecksum` (`:57`) can tell whether one is intact, `assertBackupChecksum` (`packages/db/src/backup.ts:71`) refuses one that is not, `planBackupRotation` (`packages/db/src/backup-rotation.ts:45`) decides which files to keep, and `mergeBackup` (`packages/db/src/sync.ts:725`) is the way one comes back. What is missing is the decision: nothing classifies the damage, so nothing chooses between repairing in place, importing a verified backup and starting fresh.
- **Arabic and RTL:** Step labels are Arabic-ready.

### HIS-373 Telling the member what was lost

- **Parent / sub-features:** parent HIS-370, children HIS-373.1 to HIS-373.2
- **What it does:** Reports the loss in plain counts by kind, with one action to see the affected items where any survive.
- **Rules and edge cases:**
  1. The report names counts per kind, never a byte figure alone.
  2. Drafts and queued changes that were lost are named first, because they were never on the server.
  3. The report states the recovery step that produced the current state.
  4. An affected item that still exists on the server is offered as a link.
  5. The report is shown once and stays available in settings.
  6. A test asserts the ordering of the counts and the link for a surviving item.
- **Data:** local report; nothing server-side.
- **API and events:** local only.
- **UI:** a report screen and a settings entry to reopen it.
- **Repo placement:** `packages/core/src/recovery/report.ts` (new).
- **Dependencies:** HIS-371, HIS-372, HIS-172.
- **Acceptance:**
  - [ ] Counts appear per kind.
  - [ ] Lost drafts are named first.
  - [ ] The step that produced the state is stated.
  - [ ] Surviving items are linked.
- **Test plan:** unit tests over the report; a link test; a component test.
- **Sources:** none external.
- **Baseline:** [ ] No loss report exists because no recovery path reports anything. The nearest block is `buildDiagnosticsBundle` (`packages/core/src/diagnostics/bundle.ts:65`), and it reports app and schema facts, table counts, recent errors and deck health, not a loss by kind.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms.

### HIS-374 Preventing a repeat

- **Parent / sub-features:** parent HIS-370, children HIS-374.1 to HIS-374.2
- **What it does:** Records the conditions that preceded the damage and adjusts the app's behavior, such as refusing a migration on a nearly full disk.
- **Rules and edge cases:**
  1. The conditions recorded are: free disk at the time, app version, last migration, and whether the process was killed.
  2. A migration refuses to start when free disk is below twice the database size (proposal).
  3. A refused migration leaves the database unchanged and states the space needed.
  4. The startup check runs more often after a recovery for 7 days.
  5. Conditions are local only and never uploaded automatically.
  6. A test asserts the refusal threshold and the unchanged database.
- **Data:** local condition record; nothing server-side.
- **API and events:** local only.
- **UI:** the space-needed message in the migration failure state.
- **Repo placement:** `packages/core/src/recovery/conditions.ts` (new); `packages/db/src/migrations/runner.ts`.
- **Dependencies:** HIS-370, HIS-130, HIS-131.
- **Acceptance:**
  - [ ] The four conditions are recorded.
  - [ ] A low-disk migration is refused.
  - [ ] The database is unchanged after a refusal.
  - [ ] Checks run more often for 7 days after a recovery.
- **Test plan:** unit tests with a stubbed disk size; a refusal test; a schedule test.
- **Sources:** none external; the space multiple and 7-day window are our proposals.
- **Baseline:** [ ] No condition record exists and a migration does not check free disk: no `statfs` or free-space call appears in `packages` or `apps`, and `runMigrations` (`packages/db/src/migrations/runner.ts:119`) takes no space input.
- **Arabic and RTL:** The space message uses Western digits with a localized unit.

### HIS-375 A corruption report a member can copy

- **Parent / sub-features:** parent HIS-370, children HIS-375.1 to HIS-375.2
- **What it does:** Produces a short block about the damage with no content and no names, matching the shape of the sync diagnostic.
- **Rules and edge cases:**
  1. The block holds the check result, the classification, the step outcomes, the app version, the platform and the condition record.
  2. It holds no page text, no file names, no member names and no server address.
  3. It is capped at 2,000 characters.
  4. It is generated on demand and never uploaded automatically.
  5. It is available after a recovery, from the report screen and from settings.
  6. A test asserts no content or name appears for a seeded database.
- **Data:** generated locally.
- **API and events:** none.
- **UI:** a copy action on the report screen and in settings.
- **Repo placement:** `packages/core/src/recovery/diagnostics.ts` (new).
- **Dependencies:** HIS-370, HIS-373, HIS-285.
- **Acceptance:**
  - [ ] The block holds only the stated facts.
  - [ ] No content, names or addresses appear.
  - [ ] It stays under 2,000 characters.
  - [ ] Nothing is uploaded automatically.
- **Test plan:** a seeded-database test; a length test; a manual copy check.
- **Sources:** none external.
- **Baseline:** [ ] No corruption diagnostic exists. The nearest is `buildDiagnosticsBundle` (`packages/core/src/diagnostics/bundle.ts:65`), which carries the app version, platform, schema version, table counts, recent errors and deck health, so it has no check result, no classification and no step outcome to report.
- **Arabic and RTL:** The block is English keys and values by design; the surrounding label is Arabic-ready.
