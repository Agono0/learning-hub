# 13.121 Navigation layout preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NVG-001, NVG-002, NVG-003, NVG-004, NVG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NVG-001 Primary navigation model

- **Parent / sub-features:** DSH-001.
- **What it does:** the main navigation (tabs or rail per form factor) documents its model and offers the platform-appropriate choices.
- **Rules and edge cases:**
  1. The model per form factor (phone tabs, wide-screen rail) states in settings with a diagram.
  2. Tab order is learner-configurable within the fixed set, per device.
  3. The active section indicator meets contrast rules (verified tokens) in all themes.
  4. Navigation state restores on app relaunch per platform convention, stated per platform.
  5. The layout passes the RTL-005 suite in both locales.
- **Data:** Nav prefs on device.
- **API and events:** Layout system.
- **UI:** Navigation settings.
- **Repo placement:** Settings; appearance.
- **Dependencies:** DSH-001, RTL-005, THM-001.
- **Acceptance:**
  - [ ] Order persistence (UI test).
  - [ ] Contrast pass (unit test via tokens).
- **Test plan:** UI; unit.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL navigation mirrored per RTL-001.

### NVG-002 Back behavior consistency

- **Parent / sub-features:** NVG-001.
- **What it does:** back behavior follows one documented model: hierarchical back, with tab-switch memory, identical across platforms within platform conventions.
- **Rules and edge cases:**
  1. The model document lists per-surface back targets.
  2. Deep links land with a synthetic back stack so back never exits unexpectedly, tested.
  3. Form-confirm-on-leave (EDT-004) intercepts back with unsaved changes.
  4. Platform back gestures and buttons behave identically within a platform.
  5. Deviations per platform list in the DEV-005 matrix.
- **Data:** None.
- **API and events:** Navigation system.
- **UI:** Back behavior.
- **Repo placement:** Global.
- **Dependencies:** DEV-005, EDT-004, NVG-001.
- **Acceptance:**
  - [ ] Deep-link back stack (UI test).
  - [ ] Unsaved-changes intercept (UI test).
- **Test plan:** UI.
- **Sources:** Platform conventions; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### NVG-003 Quick-switch and recents

- **Parent / sub-features:** NVG-001.
- **What it does:** a quick-switcher (keyboard or gesture) jumps between recent surfaces with their titles and types shown.
- **Rules and edge cases:**
  1. The recents list caps at 10, most-recent first, stated.
  2. Entries show surface type icons with accessible names.
  3. The switcher opens by shortcut (KBD-004) and a gesture where the platform supports one.
  4. Sensitive surfaces (exam player) exclude from recents during active attempts, stated.
  5. The list clears on demand from settings.
- **Data:** Recents list on device.
- **API and events:** Navigation system.
- **UI:** Quick-switcher.
- **Repo placement:** Global.
- **Dependencies:** ARE-545, KBD-004, NVG-001.
- **Acceptance:**
  - [ ] Exam exclusion (UI test).
  - [ ] Cap behavior (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### NVG-004 Breadcrumb and context headers

- **Parent / sub-features:** NVG-001.
- **What it does:** deep surfaces show context headers (deck > card, workspace > exam > question) with each level tappable.
- **Rules and edge cases:**
  1. Headers truncate middle levels first, keeping the current and root visible, tested at small widths.
  2. Each level announces to screen readers as a navigation landmark.
  3. The header reflects renames live.
  4. RTL layouts order the trail per locale direction (RTL-001).
  5. The header hides during exams and focus sessions per CFL-003 quiet rules.
- **Data:** None.
- **API and events:** Navigation system.
- **UI:** Context headers.
- **Repo placement:** Global.
- **Dependencies:** ACC-002, CFL-003, NVG-001, RTL-001.
- **Acceptance:**
  - [ ] Truncation correct (UI test).
  - [ ] Landmark announced (manual pass).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL trail order tested.

### NVG-005 Navigation reset and sanity

- **Parent / sub-features:** NVG-001.
- **What it does:** a settings action returns navigation to the default view and clears stuck states, with the scope stated.
- **Rules and edge cases:**
  1. The action lists what resets (open surfaces, recents, split layouts) and what never resets (data, drafts).
  2. The action needs no confirm beyond one tap since nothing deletes, stated in copy.
  3. Support instructions reference this action for stuck-navigation cases.
  4. The action logs to diagnostics (DVO-002) as an event line.
  5. The reset works from any surface.
- **Data:** None.
- **API and events:** Navigation system.
- **UI:** Reset action.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-002, NVG-001, NVG-003.
- **Acceptance:**
  - [ ] Scope honored (UI test).
  - [ ] Works from any surface (UI test set).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
