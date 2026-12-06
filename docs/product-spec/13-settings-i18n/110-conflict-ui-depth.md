# 13.110 Conflict UI depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CFL-001, CFL-002, CFL-003, CFL-004, CFL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CFL-001 Conflict presentation model

- **Parent / sub-features:** QUE-004.
- **What it does:** each conflict renders as a comparison: two versions side by side with their edit times, device names and field highlights.
- **Rules and edge cases:**
  1. Changed fields highlight; unchanged fields collapse by default.
  2. Device names come from the device registry (DEV-004) with trust labels (SSN-004).
  3. The presentation states which version is currently winning per the SYN policy.
  4. Both locales render the comparison with direction handled per field content (RTL-001).
  5. The view works offline for local conflicts.
- **Data:** Conflict rows with version data.
- **API and events:** Sync engine.
- **UI:** Conflict comparison.
- **Repo placement:** Settings; sync.
- **Dependencies:** DEV-004, QUE-004, RTL-001, SSN-004, SYN-001.
- **Acceptance:**
  - [ ] Highlights correct (UI test).
  - [ ] Offline render (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Field content direction honored.

### CFL-002 Merge-assist for text fields

- **Parent / sub-features:** CFL-001.
- **What it does:** text conflicts offer merge-assist: both versions editable into a merged result with per-paragraph pick actions.
- **Rules and edge cases:**
  1. Merge-assist never auto-merges; every merged paragraph is a deliberate pick or edit.
  2. The merged result previews fully before applying.
  3. Undo (EDT-001) covers the merge application.
  4. The assist handles Arabic text with correct bidi rendering per paragraph.
  5. Long documents paginate the assist; position preserves on picks.
- **Data:** Merge working state.
- **API and events:** Sync engine.
- **UI:** Merge assist.
- **Repo placement:** Settings; sync; editors.
- **Dependencies:** CFL-001, EDT-001, RTL-004.
- **Acceptance:**
  - [ ] Preview accuracy (UI test).
  - [ ] Undo restores (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic paragraphs render correctly in the assist.

### CFL-003 Conflict-free surface guarantee

- **Parent / sub-features:** CFL-001.
- **What it does:** study and exam surfaces never show conflict UI mid-flow; conflicts surface only in the sync area and a non-blocking badge.
- **Rules and edge cases:**
  1. The badge (BDG block) counts unresolved conflicts without interrupting study.
  2. Exam content conflicts resolve by keep-both policy automatically (SYN rules); learners never see exam conflicts mid-exam.
  3. The guarantee lists per surface in the entry and has UI tests.
  4. Conflicts on items currently open defer their surface prompt until the editor closes.
  5. The badge links the conflict list directly.
- **Data:** Badge state from conflict rows.
- **API and events:** Sync engine.
- **UI:** Badge; deferral behavior.
- **Repo placement:** Global.
- **Dependencies:** ARE-399, BDG-001, CFL-001, SYN-001.
- **Acceptance:**
  - [ ] No mid-exam conflict UI (UI test).
  - [ ] Deferral on open editor (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CFL-004 Conflict history

- **Parent / sub-features:** CFL-001.
- **What it does:** resolved conflicts keep a history row: what conflicted, which resolution, when, on which device.
- **Rules and edge cases:**
  1. History rows show the losing version's summary so decisions stay auditable.
  2. History retention follows the sync metadata retention (SYN block), stated.
  3. The history filters by item type and date.
  4. Rows link the affected item where it still exists.
  5. History exports with diagnostics (QUE-005) with content scrubbed to summaries.
- **Data:** Conflict history rows.
- **API and events:** Sync engine.
- **UI:** History list.
- **Repo placement:** Settings; sync.
- **Dependencies:** CFL-001, QUE-005, SYN-001.
- **Acceptance:**
  - [ ] History written on resolve (handler test).
  - [ ] Scrubbed export (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CFL-005 Conflict prevention hints

- **Parent / sub-features:** CFL-001.
- **What it does:** the conflict screen shows a plain-language hint on how conflicts happen (same item edited on two offline devices) and how to reduce them.
- **Rules and edge cases:**
  1. The hint names the actual devices involved in recent conflicts where known.
  2. The hint never blames the learner; wording reviewed (I18N block).
  3. A link explains sync timing honestly (SLP-001 background rules).
  4. The hint shows once per session, dismissible, with a do-not-show option.
  5. Hints exist in both locales.
- **Data:** Hint display state.
- **API and events:** Sync engine.
- **UI:** Hint card.
- **Repo placement:** Settings; sync.
- **Dependencies:** CFL-001, I18N-001, SLP-001.
- **Acceptance:**
  - [ ] Once per session (UI test).
  - [ ] Wording review pass (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
