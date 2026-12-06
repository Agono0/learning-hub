# 13.97 Offline queue settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QUE-001, QUE-002, QUE-003, QUE-004, QUE-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QUE-001 Queue visibility screen

- **Parent / sub-features:** OFF-001.
- **What it does:** a settings screen lists every pending sync operation: type, size, age and target, with per-item cancel where safe.
- **Rules and edge cases:**
  1. Items group by destination (sync peer, relay, backup).
  2. Cancel is offered only for operations whose cancellation keeps data consistent; others explain why not.
  3. The screen states that queued items are already saved locally and safe.
  4. Failed items show their error in plain words with a retry action.
  5. The screen renders offline (it describes local state).
- **Data:** Queue rows from sync engine.
- **API and events:** Sync engine.
- **UI:** Queue screen.
- **Repo placement:** Settings; sync.
- **Dependencies:** OFF-001, SYN-001.
- **Acceptance:**
  - [ ] Items listed with details (UI test).
  - [ ] Safe cancel works (integration test).
- **Test plan:** UI; integration.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### QUE-002 Queue priority rules

- **Parent / sub-features:** QUE-001.
- **What it does:** the queue drains by documented priority: user-initiated shares and backups first, routine sync next, media last.
- **Rules and edge cases:**
  1. The priority order shows in the queue screen's info text.
  2. A waiting user action (send, publish) preempts background media transfers.
  3. Priority never starves media permanently; aging items promote, stated in docs.
  4. Priority decisions log at debug level (DVO-002) for support.
  5. The order is identical across platforms (DEV-005 matrix).
- **Data:** Priority tags on queue rows.
- **API and events:** Sync engine.
- **UI:** Priority info text.
- **Repo placement:** Settings; sync.
- **Dependencies:** DEV-005, DVO-002, QUE-001.
- **Acceptance:**
  - [ ] Preemption works (integration test).
  - [ ] Aging promotion (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (crypto-sync verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### QUE-003 Queue storage budget

- **Parent / sub-features:** QUE-001.
- **What it does:** queued data counts against a stated budget; nearing the budget warns with exact numbers and cleanup actions.
- **Rules and edge cases:**
  1. The budget shares the storage screen's accounting (STG-001).
  2. At 80 percent the app warns once per session with size and biggest items.
  3. At the limit, new captures pause with a clear explanation and paths to free space.
  4. The budget is configurable within safe bounds stated in the UI.
  5. Queued media shows compressed sizes, matching what will transfer.
- **Data:** Budget config; size accounting.
- **API and events:** Sync engine; storage routes.
- **UI:** Budget warnings.
- **Repo placement:** Settings; sync; storage.
- **Dependencies:** QUE-001, STG-001, STG-002.
- **Acceptance:**
  - [ ] Warn at 80 percent (unit test).
  - [ ] Pause at limit explained (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### QUE-004 Conflict queue handling

- **Parent / sub-features:** QUE-001.
- **What it does:** sync conflicts surface in the queue screen with their resolution options (SYN block rules) and stay actionable offline.
- **Rules and edge cases:**
  1. Each conflict shows both versions' summaries (title, edit time, device).
  2. Resolutions apply immediately locally and queue the outcome.
  3. Unresolved conflicts never block unrelated queue items.
  4. The conflict count badges the sync settings row (BDG block conventions).
  5. Conflict policy defaults (keep both) are stated beside the list.
- **Data:** Conflict rows with version summaries.
- **API and events:** Sync engine.
- **UI:** Conflict list.
- **Repo placement:** Settings; sync.
- **Dependencies:** BDG-001, QUE-001, SYN-001.
- **Acceptance:**
  - [ ] Offline resolution queues (integration test).
  - [ ] No head-of-line blocking (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### QUE-005 Queue diagnostics export

- **Parent / sub-features:** QUE-001.
- **What it does:** a diagnostics bundle of queue state (types, sizes, errors, no content) exports for support.
- **Rules and edge cases:**
  1. The bundle contains metadata only: counts, sizes, error codes, timings.
  2. The export screen lists exactly what the bundle contains before creating it.
  3. The export scrubs identifiers per STG-005 rules.
  4. The bundle writes to the shared files area with a timestamped name.
  5. No diagnostics ever leave the device automatically.
- **Data:** Diagnostics bundle file.
- **API and events:** Sync engine; files.
- **UI:** Diagnostics export.
- **Repo placement:** Settings; sync; advanced.
- **Dependencies:** DVO-003, QUE-001, STG-005.
- **Acceptance:**
  - [ ] Bundle metadata-only (unit test).
  - [ ] Contents listed pre-export (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
