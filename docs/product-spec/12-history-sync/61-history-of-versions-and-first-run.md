# 12.61 History of app versions and first run

**Status:** reachable - `packages/core/src/history/version-export.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and HIS-130 to HIS-133 (migrations and versions). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-870 version tags and COL-880 first-run state sync and age.

### HIS-670 Version tags in history

- **Parent / sub-features:** parent HIS-000, children HIS-670.1 to HIS-670.2
- **What it does:** States what history keeps about versions.
- **Rules and edge cases:**
  1. Each edit row keeps the schema version that wrote it.
  2. Rows are never rewritten when the schema moves on.
  3. A reader of old rows applies the migration at read (HIS-044).
  4. Rows with versions below the minimum are read-only to the app until migrated.
  5. The migration of such rows is recorded once.
  6. A test asserts that rows are not rewritten.
- **Data:** a version on edit rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/version-tags.ts` (new).
- **Dependencies:** COL-870, HIS-044
- **Acceptance:**
  - [ ] Tags kept.
  - [ ] Read-time migration.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No version tags in history exist.
- **Arabic and RTL:** None.

### HIS-671 Sync across versions

- **Parent / sub-features:** parent HIS-670, children HIS-671.1 to HIS-671.2
- **What it does:** States merge when versions differ.
- **Rules and edge cases:**
  1. A newer client's unknown fields survive a round trip through an older client.
  2. Merge uses fields both versions know and carries the rest along.
  3. A merge never downgrades a row's version.
  4. A conflict on an unknown field keeps both values for the newer client to resolve.
  5. A refused write is queued and shown as waiting for an update.
  6. A test asserts that no downgrade happens.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a waiting mark.
- **Repo placement:** `packages/core/src/sync/version-merge.ts` (new).
- **Dependencies:** COL-870, HIS-040
- **Acceptance:**
  - [ ] Unknown fields survive.
  - [ ] No downgrade.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Backup merge exists in `packages/db/src/sync.ts`; unknown field carry is not stated.
- **Arabic and RTL:** The mark is Arabic-ready.

### HIS-672 Restoring across versions

- **Parent / sub-features:** parent HIS-670, children HIS-672.1 to HIS-672.2
- **What it does:** States restore behavior.
- **Rules and edge cases:**
  1. A backup from a newer version is refused by an older app with `app_too_old` language, naming the version needed.
  2. A backup from an older version is migrated on restore and the original is kept untouched.
  3. The summary states how many rows were migrated.
  4. A failed migration restores nothing (HIS-131).
  5. The member can export the backup's raw data.
  6. A test asserts that a failed migration restores nothing.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/versions.ts` (new).
- **Dependencies:** HIS-670, HIS-131
- **Acceptance:**
  - [ ] Newer refused.
  - [ ] Older migrated.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cross version restore rule exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-673 First run state

- **Parent / sub-features:** parent HIS-670, children HIS-673.1 to HIS-673.2
- **What it does:** States how seen flags sync.
- **Rules and edge cases:**
  1. Seen and dismissed flags sync per member and merge as a set.
  2. A reset of hints syncs as a clear that wins over older dismissals.
  3. A flag for a deleted workspace is removed.
  4. Device-local hints are not synced.
  5. Flags are excluded from workspace backups.
  6. A test asserts the clear-wins rule.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/first-run.ts` (new).
- **Dependencies:** COL-880, HIS-034
- **Acceptance:**
  - [ ] Set merge.
  - [ ] Clear wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No first run sync exists.
- **Arabic and RTL:** None.

### HIS-674 First run totals

- **Parent / sub-features:** parent HIS-670, children HIS-674.1 to HIS-674.2
- **What it does:** States retention of first run counts.
- **Rules and edge cases:**
  1. Monthly totals are kept 12 months (proposal).
  2. Totals carry no member ids and no times finer than a month.
  3. Totals are excluded from member exports.
  4. Deleting the workspace deletes totals.
  5. Totals are included in owner exports as plain numbers.
  6. A test asserts month-only granularity.
- **Data:** totals rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/first-run-totals.ts` (new).
- **Dependencies:** COL-886
- **Acceptance:**
  - [ ] 12 months.
  - [ ] Month granularity.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No totals record exists.
- **Arabic and RTL:** Months follow the calendar setting.

### HIS-675 Export and audit

- **Parent / sub-features:** parent HIS-670, children HIS-675.1 to HIS-675.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. A workspace export lists the lowest and highest schema versions found in its rows.
  2. The audit shows counts of refused writes by reason.
  3. No audit row names a member.
  4. Exports state what was left out.
  5. The version list helps support without exposing content.
  6. A test asserts that audit rows carry no names.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/version-export.ts` (new).
- **Dependencies:** HIS-670, HIS-414
- **Acceptance:**
  - [ ] Range listed.
  - [ ] Audit has no names.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.
