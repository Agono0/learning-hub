# 26. Local sync: data migration edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per migration failure mode. Migration numbering rule: new migration, number assigned at implementation. These entries cover interrupted, failed and contested migrations of the sync-state store and vault formats.

### LSYN-179 Migration interruption atomicity

- **Parent / sub-features:** 23-data-lifecycle.
- **What it does:** Crashes mid-migration.
- **Rules and edge cases:**
  1. Migrations are transactional: an interrupted migration rolls back completely (new rule).
  2. Long migrations checkpoint per batch and resume, never restart from zero (new rule).
  3. Migration state is detectable on next launch; the app never opens a half-migrated store (new rule).
  4. Migration progress shows for long migrations with an honest estimate (new rule).
- **Data:** Migration journal.
- **API and events:** None.
- **UI:** Migration progress.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Kill at any point resumes or rolls back cleanly.
- **Test plan:** Kill-point matrix per migration.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress strings localized.

### LSYN-180 Migration under low disk

- **Parent / sub-features:** LSYN-093, LSYN-179.
- **What it does:** Migrations that need temporary space.
- **Rules and edge cases:**
  1. Migrations preflight free space like sessions do (LSYN-093), needing twice the store size (proposal) (new rule).
  2. Below the floor, migration defers and the old version keeps working read-only (new rule).
  3. Deferred migration reminds on each launch with the space needed (new rule).
  4. Migration temp files follow the LSYN-095 lifecycle (new rule).
- **Data:** Temp migration files.
- **API and events:** None.
- **UI:** Deferral notice.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** LSYN-093, LSYN-095, LSYN-179.
- **Acceptance:**
  - [ ] Low disk defers safely, never corrupts.
- **Test plan:** Low-disk migration attempt.
- **Sources:** Space factor is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### LSYN-181 Multi-version migration chains

- **Parent / sub-features:** LSYN-179.
- **What it does:** Vaults skipping several app versions.
- **Rules and edge cases:**
  1. Migration chains run oldest to newest in order; no skipping (new rule).
  2. Every migration is idempotent so a resumed chain is safe (new rule).
  3. Chains are tested from every supported starting version to current (proposal window: two major versions back) (new rule).
  4. A chain step with no changes for a version is a no-op, not an error (new rule).
- **Data:** Migration chain records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** LSYN-179.
- **Acceptance:**
  - [ ] Any supported start version reaches current.
- **Test plan:** Chain matrix per release.
- **Sources:** Window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-182 Migration during active sync

- **Parent / sub-features:** LSYN-107, LSYN-179.
- **What it does:** Schema migration with sync sessions running.
- **Rules and edge cases:**
  1. Migration pauses outbound and inbound sessions like key rotation (LSYN-107) (new rule).
  2. Peers see ordinary waiting during migration (new rule).
  3. Post-migration sessions reconcile per LSYN-090 when cursors changed (new rule).
  4. Migration never runs concurrently with compaction (LSYN-122) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Waiting states.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** LSYN-090, LSYN-107, LSYN-122, LSYN-179.
- **Acceptance:**
  - [ ] Migration with live sessions never corrupts.
- **Test plan:** Migration during active sessions.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-183 Migration failure escalation

- **Parent / sub-features:** LSYN-179.
- **What it does:** A migration that fails even with retry.
- **Rules and edge cases:**
  1. A failed migration keeps the vault read-only and offers diagnostics export (aligns with PLAT-537) (new rule).
  2. Support receives the failure class and step, never vault content (new rule).
  3. A documented repair path exists per migration failure class (new rule).
  4. The user can always export data before any repair attempt (aligns with LSYN-124) (new rule).
- **Data:** Failure records.
- **API and events:** None.
- **UI:** Failure and export flow.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** LSYN-124, LSYN-179, PLAT-537.
- **Acceptance:**
  - [ ] Failures never strand data without an export path.
- **Test plan:** Forced failure per class.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow strings localized.

### LSYN-184 Migration telemetry

- **Parent / sub-features:** LSYN-179.
- **What it does:** Measuring migration health in the field.
- **Rules and edge cases:**
  1. Telemetry records migration steps, durations and failure classes only (aligns with LSYN-040) (new rule).
  2. Slow-migration outliers feed performance work (new rule).
  3. Opt-out silences migration telemetry (LSYN-144) (new rule).
  4. Migration telemetry versions with the migration that produced it (new rule).
- **Data:** Migration metrics.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** LSYN-144, LSYN-179.
- **Acceptance:**
  - [ ] Telemetry carries no content.
- **Test plan:** Telemetry capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-185 Peer cursor format migration

- **Parent / sub-features:** LSYN-090, LSYN-179.
- **What it does:** Migrating sync cursors and device records.
- **Rules and edge cases:**
  1. Cursor format changes migrate in place where possible; otherwise cursors rebuild via full reconciliation (LSYN-090) (new rule).
  2. Device records migrate preserving trust; trust never re-bootstraps from a migration (aligns with DISC-094) (new rule).
  3. Peers on old versions interoperate during cursor migration per DISC-145 (new rule).
  4. Cursor migrations are covered by the same chain tests (LSYN-181) (new rule).
- **Data:** Cursor store.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/` (`new`).
- **Dependencies:** DISC-094, DISC-145, LSYN-090, LSYN-181.
- **Acceptance:**
  - [ ] Cursor migration never loses trust or history.
- **Test plan:** Cursor migration matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-186 Migration rollback policy

- **Parent / sub-features:** LSYN-179, PLAT-504.
- **What it does:** Whether a migration can be undone.
- **Rules and edge cases:**
  1. Migrations are one-way; rollback means restore from backup (aligns with PLAT-504) (new rule).
  2. Pre-migration backups are taken automatically when the store is small enough (proposal threshold) (new rule).
  3. Backup retention follows 23-data-lifecycle (new rule).
  4. The no-rollback policy is documented for support (new rule).
- **Data:** Pre-migration backups.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/db/src/` migrations (`unknown`).
- **Dependencies:** LSYN-179, PLAT-504.
- **Acceptance:**
  - [ ] Backup-before-migration holds under the threshold.
- **Test plan:** Backup creation verification.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
