# 24.59 Exam blueprint assembly depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-462+). Anchors: question mix ARE-012, bank ARE-375, variants ARE-458, editor ARE-419.

### ARE-462 Blueprint definition model

- **Parent / sub-features:** ARE-012.
- **What it does:** a blueprint is a saved, reusable spec: topic weights, difficulty mix, question-type quotas and total length.
- **Rules and edge cases:**
  1. Blueprints save per workspace and per teacher, with names and versions.
  2. Editing a blueprint never retroactively changes assembled exams; versions fork (ARE-177 rules).
  3. The blueprint states its tolerance: exact quotas or nearest-fit with a stated fill order.
  4. Blueprints export and import as text (ARE-379 rules) with validation errors listed.
  5. A blueprint with no matching pool coverage shows coverage warnings at save time.
- **Data:** Blueprint rows with versions.
- **API and events:** Exam routes; workspace routes.
- **UI:** Blueprint editor.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-012, ARE-177, ARE-375, ARE-379.
- **Acceptance:**
  - [ ] Version fork on edit (unit test).
  - [ ] Import validation errors listed (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-463 Assembly algorithm behavior

- **Parent / sub-features:** ARE-462.
- **What it does:** assembly fills blueprint slots from the pool deterministically from a seed, with documented tie-breaks.
- **Rules and edge cases:**
  1. Same seed plus same pool yields the same exam, verified by test.
  2. Tie-break order (least-used, then least-recent, then random) is documented and stable.
  3. Underspecified slots list as warnings with the pool's actual coverage numbers.
  4. Assembly runs offline against the synced pool snapshot.
  5. The assembled exam records its seed, blueprint version and pool snapshot id.
- **Data:** Assembly records per exam.
- **API and events:** Exam routes.
- **UI:** Assembly preview.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-375, ARE-458, ARE-462.
- **Acceptance:**
  - [ ] Determinism from seed (unit test).
  - [ ] Provenance recorded (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-464 Assembly preview and adjustment

- **Parent / sub-features:** ARE-463.
- **What it does:** the editor previews the assembled exam with per-slot pool alternatives; swapping a slot reseeds only that slot.
- **Rules and edge cases:**
  1. The preview shows each slot's fill reason (quota, difficulty, tie-break) on demand.
  2. Manual swaps mark as pinned; re-assembly keeps pins.
  3. The preview estimates duration from per-question time estimates where authored.
  4. Adjustments never touch the pool; they only affect this exam's slots.
  5. The preview works offline from the pack snapshot.
- **Data:** Slot pin rows per exam.
- **API and events:** Exam routes.
- **UI:** Assembly preview UI.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-419, ARE-463.
- **Acceptance:**
  - [ ] Pin survives re-assembly (unit test).
  - [ ] Fill reasons shown (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-465 Blueprint coverage analytics

- **Parent / sub-features:** ARE-462.
- **What it does:** per blueprint, analytics show pool coverage: how many slots can fill distinctly, and which topics run thin.
- **Rules and edge cases:**
  1. Coverage numbers update as the pool changes, computed on demand.
  2. Thin topics list with the exact shortfall counts.
  3. The analytics link the bank's filtered view (ARE-375) pre-filtered to the thin topic.
  4. Coverage per blueprint version is kept so historical assemblies stay explainable.
  5. No learner data appears in coverage analytics; it is pool metadata only.
- **Data:** Computed from pool rows.
- **API and events:** Exam routes; analytics.
- **UI:** Coverage views.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-375, ARE-462.
- **Acceptance:**
  - [ ] Shortfall counts exact (unit test).
  - [ ] Versioned coverage (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-466 Blueprint sharing across workspace

- **Parent / sub-features:** ARE-462.
- **What it does:** blueprints share inside a workspace like rubrics (ARE-440), with usage counts and fork-on-edit.
- **Rules and edge cases:**
  1. Shared blueprints attribute their author (PFL-001 name).
  2. Importing a shared blueprint copies it; no live link exists.
  3. The library lists which exams used which blueprint version.
  4. Deleting a shared blueprint never affects assembled exams.
  5. Blueprints include in workspace exports (ARE-370).
- **Data:** Blueprint library rows.
- **API and events:** Workspace routes.
- **UI:** Blueprint library.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-370, ARE-440, ARE-462, PFL-001.
- **Acceptance:**
  - [ ] Copy semantics (unit test).
  - [ ] Export inclusion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-467 Blueprint quality checks

- **Parent / sub-features:** ARE-462.
- **What it does:** saving a blueprint runs checks: weights sum to 100, quotas achievable against pool, type quotas valid for the region's exam format where set.
- **Rules and edge cases:**
  1. Check failures block save with per-check messages.
  2. Warnings (thin coverage) allow save with acknowledgment, logged.
  3. Regional-format checks apply only when the exam states a format (ARE-027), and remain `proposal` heuristics.
  4. The check list is versioned with the blueprint schema.
  5. Checks rerun on import (ARE-379).
- **Data:** Check results per save.
- **API and events:** Exam routes.
- **UI:** Check messages.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-027, ARE-379, ARE-462, ARE-465.
- **Acceptance:**
  - [ ] Sum check blocks (unit test).
  - [ ] Warning acknowledgment logged (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design; regional format heuristics [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
