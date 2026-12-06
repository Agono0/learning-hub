# 13.175 Quick settings switcher (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SWT-001, SWT-002, SWT-003, SWT-004, SWT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SWT block: a quick settings switcher surface (theme, focus, data saver, scene) reachable from the app menu, with learner-chosen contents. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SWT-001 Switcher contents

- **Parent / sub-features:** Parent surface: Settings -> General -> Quick settings.
- **What it does:** the switcher carries the learner's chosen toggles from a documented catalog (theme mode, focus mode, scene, data saver, reading aids).
- **Rules and edge cases:**
  1. The catalog lists toggles with their owning settings surface; at most eight render, documented.
  2. Each toggle shows its current state truthfully, reading live state, never cached.
  3. The configuration persists per device with a sync opt-in.
  4. Toggles that change behavior confirm where their owning surface requires it (scene switching follows SCN-004).
  5. The switcher never carries destructive or account actions, stated.
- **Data:** Per-device switcher rows.
- **API and events:** Reads live settings state.
- **UI:** Switcher editor.
- **Repo placement:** Settings -> General -> Quick settings; app menu.
- **Dependencies:** MNU-001, SCN-004, SYN-001.
- **Acceptance:**
  - [ ] Live state accuracy (UI test).
  - [ ] Catalog bounds (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Toggle labels localize.

### SWT-002 Switcher access paths

- **Parent / sub-features:** Parent surface: Settings -> General -> Quick settings.
- **What it does:** the switcher opens from the app menu, a keyboard shortcut, and an optional home-surface affordance; each path toggles.
- **Rules and edge cases:**
  1. Paths toggle independently; the menu entry is always present (MNU-001), others are choices.
  2. The shortcut lists in KBD-004.
  3. The home affordance renders per the home composition rules (PBX-005).
  4. The switcher opens above the current surface without navigation, documented.
  5. Focus management follows DLG-002 on open and close.
- **Data:** Per-device path flags.
- **API and events:** Local state.
- **UI:** Access toggles.
- **Repo placement:** Settings -> General -> Quick settings.
- **Dependencies:** DLG-002, KBD-004, PBX-005, SWT-001.
- **Acceptance:**
  - [ ] Non-navigation open (UI test).
  - [ ] Focus behavior (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SWT-003 State change feedback

- **Parent / sub-features:** Parent surface: Settings -> General -> Quick settings.
- **What it does:** toggling in the switcher gives immediate feedback: the toggle animates to the new state and a one-line confirmation states what changed.
- **Rules and edge cases:**
  1. The confirmation states the new state in plain words (Data saver on), never generic success text.
  2. Failed changes revert the toggle and show the reason (ERR rules).
  3. Feedback respects reduced motion (ACC-003) and haptic settings (HTS block).
  4. The confirmation auto-dismisses; it never blocks the switcher.
  5. Changes apply to the live session immediately, tested per toggle.
- **Data:** None.
- **API and events:** Settings state.
- **UI:** Toggle feedback.
- **Repo placement:** Quick settings switcher.
- **Dependencies:** ACC-003, HTS-002, SWT-001.
- **Acceptance:**
  - [ ] Plain-state copy (UI test).
  - [ ] Revert on failure (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Feedback copy ships in both locales.

### SWT-004 Switcher and exam contexts

- **Parent / sub-features:** Parent surface: Settings -> General -> Quick settings.
- **What it does:** during exam attempts the switcher restricts to exam-safe toggles (reading aids per accommodation, nothing that leaves the attempt); the restriction states in the docs.
- **Rules and edge cases:**
  1. The exam-safe subset lists in the docs; navigation-leaving toggles disable with an explanation.
  2. The attempt's own controls (flag, review sheet) never live in the switcher, documented separation.
  3. The restriction enforces at the switcher, not by hiding it, stated.
  4. The behavior holds in practice sessions only where the workspace applies exam rules.
  5. A UI test covers the restricted state.
- **Data:** None.
- **API and events:** Settings state.
- **UI:** Restricted switcher state.
- **Repo placement:** Exam player; quick settings switcher.
- **Dependencies:** ARE-656, CUE-004, SWT-001.
- **Acceptance:**
  - [ ] Restriction enforcement (UI test).
  - [ ] Explanation rendering (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SWT-005 Switcher analytics exclusion

- **Parent / sub-features:** Parent surface: Settings -> General -> Quick settings.
- **What it does:** switcher usage (which toggles, how often) never feeds analytics; the docs state this alongside the overlay rules (OVL-005).
- **Rules and edge cases:**
  1. No event pipeline carries switcher interactions, verified by code review.
  2. Local usage display, if ever added, would follow the RBN-005 opt-in rules; currently none exists, stated.
  3. The exclusion covers diagnostics bundles (no toggle identifiers).
  4. The privacy copy lists the switcher among untracked surfaces.
  5. The rule documents as a standing invariant.
- **Data:** None.
- **API and events:** None.
- **UI:** Privacy copy.
- **Repo placement:** Settings -> General -> Quick settings; Settings -> Privacy.
- **Dependencies:** OVL-005, SWT-001.
- **Acceptance:**
  - [ ] No analytics calls (code review check).
  - [ ] Copy presence (copy check).
- **Test plan:** Code review; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
