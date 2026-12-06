# 13.109 Pending-changes review screen (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PND-001, PND-002, PND-003, PND-004, PND-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PND-001 Unified pending view

- **Parent / sub-features:** QUE-001.
- **What it does:** one screen lists every local change not yet synced: edits, deletes, new items, grouped by type with counts.
- **Rules and edge cases:**
  1. Each row shows item title, change type and age.
  2. Deletes show with their trash state (TRS-001) so the learner sees what vanishes where.
  3. The screen states that pending changes are safe locally and sync automatically.
  4. Filters by type and by age exist.
  5. The view renders offline; it describes local state.
- **Data:** Pending rows from sync engine.
- **API and events:** Sync engine.
- **UI:** Pending screen.
- **Repo placement:** Settings; sync.
- **Dependencies:** QUE-001, SYN-001, TRS-001.
- **Acceptance:**
  - [ ] Grouping correct (unit test).
  - [ ] Offline render (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PND-002 Per-item change detail

- **Parent / sub-features:** PND-001.
- **What it does:** expanding a pending item shows the field-level diff versus the last synced state.
- **Rules and edge cases:**
  1. The diff shows old and new values per changed field, never raw blobs.
  2. Long text diffs collapse with expand controls.
  3. Media changes show file names and sizes, not thumbnails of queued data.
  4. The detail states the item's sync target (peer set, relay, backup).
  5. The view is read-only; edits happen in the item's own editor, linked.
- **Data:** Computed from local rows vs sync state.
- **API and events:** Sync engine.
- **UI:** Change detail.
- **Repo placement:** Settings; sync.
- **Dependencies:** EDT-001, PND-001.
- **Acceptance:**
  - [ ] Field diff accurate (unit test).
  - [ ] Read-only enforced (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PND-003 Sync-now and hold actions

- **Parent / sub-features:** PND-001.
- **What it does:** the screen offers sync-now per target and a hold toggle that pauses automatic sync with a visible state.
- **Rules and edge cases:**
  1. Sync-now shows its outcome (sent counts, remaining) after running.
  2. Hold shows a persistent banner in settings and on the sync row until released.
  3. Hold never affects local saves; copy states local work continues normally.
  4. Hold survives restarts and lists in the queue diagnostics (QUE-005).
  5. Releasing hold triggers an immediate catch-up sync, stated.
- **Data:** Hold flag; sync trigger state.
- **API and events:** Sync engine.
- **UI:** Sync actions; hold banner.
- **Repo placement:** Settings; sync.
- **Dependencies:** PND-001, QUE-005, SYN-001.
- **Acceptance:**
  - [ ] Hold pauses sync (integration test).
  - [ ] Catch-up on release (integration test).
- **Test plan:** Integration.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PND-004 Pending-change age warnings

- **Parent / sub-features:** PND-001.
- **What it does:** changes older than a threshold (default 7 days `proposal`) surface a gentle warning with likely causes and actions.
- **Rules and edge cases:**
  1. The warning lists probable causes (offline devices, held sync, failed target) with checks.
  2. The warning repeats at most once per day, stated.
  3. Actions link the queue screen and the per-target status rows.
  4. The threshold is configurable in settings.
  5. Warning copy avoids alarm framing; unsynced work remains safe locally.
- **Data:** Warning state; threshold pref.
- **API and events:** Sync engine.
- **UI:** Age warning.
- **Repo placement:** Settings; sync; notifications.
- **Dependencies:** NCH-001, PND-001, PND-003.
- **Acceptance:**
  - [ ] Threshold honored (unit test).
  - [ ] Daily repeat cap (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PND-005 Bulk discard with preview

- **Parent / sub-features:** PND-001.
- **What it does:** pending changes can discard in bulk per type with a preview of what reverts, treated as destructive.
- **Rules and edge cases:**
  1. The preview lists counts and sample titles per change type.
  2. Discard of creations deletes the items (to trash, TRS-001); discard of edits reverts to synced state; discard of deletes restores the items, each stated.
  3. The confirm is typed per TRS-002 conventions for large sets.
  4. Discards never propagate; they only affect local pending state, stated.
  5. The action logs in diagnostics (DVO-002) with counts only.
- **Data:** Discard operation rows.
- **API and events:** Sync engine.
- **UI:** Discard flow.
- **Repo placement:** Settings; sync; advanced.
- **Dependencies:** DVO-002, PND-001, TRS-001, TRS-002.
- **Acceptance:**
  - [ ] Revert correctness (integration test).
  - [ ] Preview accurate (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
