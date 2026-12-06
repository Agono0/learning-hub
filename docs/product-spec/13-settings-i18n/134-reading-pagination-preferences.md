# 13.134 Reading pagination preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PGV-001, PGV-002, PGV-003, PGV-004, PGV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PGV-001 Scroll versus page mode

- **Parent / sub-features:** NTE-001.
- **What it does:** long reading surfaces (notes, articles, exam instructions) offer continuous scroll or paginated mode, per surface class.
- **Rules and edge cases:**
  1. The choice persists per class per device.
  2. Page mode sizes pages to the viewport with the readability presets (FNT-004) applied.
  3. Position restore works in both modes (LST-001 rules extended to page numbers).
  4. The setting previews both modes with sample content.
  5. Exam question surfaces never paginate mid-question, stated.
- **Data:** Pagination prefs per class.
- **API and events:** Layout system.
- **UI:** Mode picker.
- **Repo placement:** Settings; appearance; reading surfaces.
- **Dependencies:** ARE-535, FNT-004, LST-001, NTE-001.
- **Acceptance:**
  - [ ] Per-class persistence (UI test).
  - [ ] Position restore both modes (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content paginates correctly.

### PGV-002 Progress indicators in reading

- **Parent / sub-features:** PGV-001.
- **What it does:** reading surfaces show position (percent or page-of-total) per learner choice, hideable.
- **Rules and edge cases:**
  1. The indicator computes from actual content length, not estimates.
  2. Hidden mode keeps position memory working, stated.
  3. The indicator never displays in exams (quiet rules), stated.
  4. The choice syncs per account.
  5. The indicator renders localized numbers (RTL-003).
- **Data:** Indicator pref.
- **API and events:** Layout system.
- **UI:** Progress indicator.
- **Repo placement:** Reading surfaces.
- **Dependencies:** PGV-001, RTL-003.
- **Acceptance:**
  - [ ] Accurate computation (unit test).
  - [ ] Exam absence (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals localize.

### PGV-003 Turn and scroll gestures

- **Parent / sub-features:** PGV-001.
- **What it does:** page-turn gestures (swipe, tap zones, keys) configure per surface with their directions listed.
- **Rules and edge cases:**
  1. Tap zones show on a diagram in settings; zone sizes meet target minimums (EGN-003).
  2. RTL content reverses turn direction per reading direction, stated and tested.
  3. Keyboard page keys list in KBD-004.
  4. Gesture conflicts with study swipes (EGN-004) resolve by surface, documented.
  5. The gestures disable individually where they conflict with the learner's tools.
- **Data:** Gesture prefs.
- **API and events:** Layout system.
- **UI:** Gesture settings.
- **Repo placement:** Settings; accessibility; reading surfaces.
- **Dependencies:** EGN-003, EGN-004, KBD-004, PGV-001, RTL-001.
- **Acceptance:**
  - [ ] RTL direction reversal (UI test).
  - [ ] Zone sizes (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL turn direction tested.

### PGV-004 Reading position sync

- **Parent / sub-features:** PGV-001.
- **What it does:** reading position syncs across devices per document, with conflict behavior documented (latest position wins with a notice).
- **Rules and edge cases:**
  1. Position syncs per document with its timestamp.
  2. A conflicting newer position offers jump-or-stay, stated.
  3. Position never syncs for exam content (attempt-scoped rules), stated.
  4. Sync timing follows SLP-001 background honesty.
  5. The feature toggles per account.
- **Data:** Position rows per document.
- **API and events:** Sync engine.
- **UI:** Position restore prompts.
- **Repo placement:** Reading surfaces; settings.
- **Dependencies:** PGV-001, SLP-001, SYN-001.
- **Acceptance:**
  - [ ] Conflict prompt (integration test).
  - [ ] Exam exclusion (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PGV-005 Print and export pagination

- **Parent / sub-features:** PGV-001.
- **What it does:** exporting reading content paginates by print rules independent of on-screen mode; the export previews page breaks.
- **Rules and edge cases:**
  1. Page breaks avoid splitting figures and their captions where detectable, stated as best-effort.
  2. The export states its page size and margins.
  3. RTL documents paginate with correct binding-edge assumption, stated.
  4. On-screen pagination choices never affect exports, stated.
  5. The preview matches output, verified by fixture.
- **Data:** Export files.
- **API and events:** Export paths.
- **UI:** Print preview.
- **Repo placement:** Reading surfaces; data.
- **Dependencies:** PGV-001, RWS-004, TBL-005.
- **Acceptance:**
  - [ ] Preview matches output (unit test).
  - [ ] RTL pagination (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic export paginates correctly.
