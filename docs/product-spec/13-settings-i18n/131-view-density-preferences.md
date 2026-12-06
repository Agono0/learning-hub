# 13.131 View density preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VWS-001, VWS-002, VWS-003, VWS-004, VWS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VWS-001 Density levels per surface class

- **Parent / sub-features:** THM-001.
- **What it does:** list and grid surfaces offer compact, standard and comfortable density, set per surface class.
- **Rules and edge cases:**
  1. The choice lists per class (browser, library, history) with previews.
  2. Compact states its tradeoff (fewer items' context visible) in plain words.
  3. Density never changes content, only spacing and row height, stated.
  4. Choices persist per device per class.
  5. The settings preview renders real sample rows in both scripts.
- **Data:** Density prefs on device.
- **API and events:** Layout system; design tokens.
- **UI:** Density picker.
- **Repo placement:** Settings; appearance.
- **Dependencies:** BRW-001, HST-001, THM-001.
- **Acceptance:**
  - [ ] Per-class persistence (UI test).
  - [ ] Preview accuracy (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic rows render at all densities.

### VWS-002 Density and accessibility interaction

- **Parent / sub-features:** VWS-001.
- **What it does:** accessibility settings (text scaling, target sizing) override density floors; the interaction matrix documents.
- **Rules and edge cases:**
  1. At 150 percent text scale and above, compact density upgrades to standard automatically, stated.
  2. Comfort target sizing (EGN-003) floors row heights; the matrix shows the effective results.
  3. The settings screen shows the effective density after accessibility adjustments.
  4. No accessibility override ever reduces below the learner's explicit accessibility choices.
  5. The matrix has per-case tests.
- **Data:** Computed effective density.
- **API and events:** Layout system.
- **UI:** Effective density display.
- **Repo placement:** Settings; accessibility; appearance.
- **Dependencies:** ACC-003, EGN-003, FNT-003, VWS-001.
- **Acceptance:**
  - [ ] Override correct (unit test).
  - [ ] Effective display accurate (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VWS-003 Grid versus list defaults

- **Parent / sub-features:** VWS-001.
- **What it does:** collection surfaces (decks, exams, media) default to grid or list per surface, learner-overridable per surface.
- **Rules and edge cases:**
  1. The default per surface lists in the entry with the reasoning (media-heavy surfaces default grid).
  2. Overrides persist per surface per device.
  3. The toggle lives on the surface and in settings, same state.
  4. Grid item aspect ratios follow the design tokens, listed.
  5. The choice never affects ordering or content.
- **Data:** View-mode prefs per surface.
- **API and events:** Layout system.
- **UI:** View toggles.
- **Repo placement:** Library surfaces; settings.
- **Dependencies:** DEK-001, MMC-001, VWS-001.
- **Acceptance:**
  - [ ] Toggle state shared (UI test).
  - [ ] Ordering unaffected (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VWS-004 Metadata prominence

- **Parent / sub-features:** VWS-001.
- **What it does:** list rows configure which metadata shows (due date, state, tags, counts) per surface, within row-space limits.
- **Rules and edge cases:**
  1. The picker shows what fits at the current density; overflow choices state they need lower density.
  2. Metadata choices persist per surface per device.
  3. Row metadata renders localized (numbers, dates per DTM block).
  4. The picker previews with the learner's actual rows where present.
  5. Choices never affect sort or filter behavior, stated.
- **Data:** Metadata prefs per surface.
- **API and events:** Layout system.
- **UI:** Metadata picker.
- **Repo placement:** Library surfaces; settings.
- **Dependencies:** DTM-001, VWS-001, VWS-003.
- **Acceptance:**
  - [ ] Fit validation (UI test).
  - [ ] Localization correct (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic metadata labels render.

### VWS-005 Density in shared and projected views

- **Parent / sub-features:** VWS-001.
- **What it does:** projected and shared-view surfaces (ARE-492 classroom) use fixed comfortable density; the docs state why (distance readability).
- **Rules and edge cases:**
  1. Classroom display modes ignore personal density, stated in the mode's help.
  2. Shared screen states (pairing views) render at comfortable density.
  3. Personal density never propagates through sync to shared surfaces.
  4. The rule lists in the density settings info text.
  5. The fixed density passes contrast rules at projection sizes (ARE-497).
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Shared surfaces.
- **Repo placement:** Classroom; sharing.
- **Dependencies:** ARE-492, ARE-497, PRS-001, VWS-001.
- **Acceptance:**
  - [ ] Fixed density on shared surfaces (UI test).
  - [ ] No propagation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
