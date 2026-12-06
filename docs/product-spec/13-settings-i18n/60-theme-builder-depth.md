# 13.60 Theme builder depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: THB-001, THB-002, THB-003, THB-004, THB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### THB-001 Custom color theme builder

- **Parent / sub-features:** THM-001.
- **What it does:** learners build a custom theme from the token set (verified design tokens): background, surface, text, accent, success, warning, danger.
- **Rules and edge cases:**
  1. Every color pick runs the verified parseColor; invalid input is refused inline with the reason.
  2. Text-on-surface pairs must pass assertAA (verified) before the theme saves; failures name the failing pair.
  3. A live preview shows cards, buttons and exam states with the chosen colors.
  4. Themes save with a name and duplicate for editing.
  5. Custom themes sync per account.
- **Data:** Theme rows with token values.
- **API and events:** Settings routes.
- **UI:** Theme builder.
- **Repo placement:** Settings; appearance.
- **Dependencies:** THM-001.
- **Acceptance:**
  - [ ] A failing pair refuses save and names it (unit test).
  - [ ] Invalid color input refused inline (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview includes Arabic text samples.

### THB-002 Theme contrast report

- **Parent / sub-features:** THB-001.
- **What it does:** each saved theme carries a contrast report listing every pair's ratio, computed with the verified contrastRatio.
- **Rules and edge cases:**
  1. The report lists ratios to two decimals next to the AA threshold.
  2. The report recomputes on any color change.
  3. Pairs at exactly the threshold pass and are marked as borderline.
  4. The report exports as text for sharing or support.
  5. Borderline pairs get a one-line suggestion (darken, lighten) without auto-fixing.
- **Data:** Computed from theme rows.
- **API and events:** Design tokens module.
- **UI:** Report panel.
- **Repo placement:** Settings; appearance.
- **Dependencies:** THB-001.
- **Acceptance:**
  - [ ] Reported ratios equal contrastRatio output (unit test).
  - [ ] Borderline pairs flagged (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Report strings are catalog entries.

### THB-003 Scheduled theme switching

- **Parent / sub-features:** THM-001.
- **What it does:** light and dark themes switch on a schedule: sunset-sunrise (location-based) or fixed times.
- **Rules and edge cases:**
  1. Sunset-sunrise uses coarse location with the privacy statement shown once (PER-006 link); denying location falls back to fixed times.
  2. Fixed times follow the device timezone and update on travel (TWF block).
  3. A manual override always wins until the next scheduled switch; the state shows which is active.
  4. Switching animates once under normal motion settings and is instant under reduced motion (ARE-323 pattern).
  5. The schedule never changes theme mid-review without completing the current card render.
- **Data:** Schedule rows in settings store.
- **API and events:** Local; location services.
- **UI:** Schedule picker.
- **Repo placement:** Settings; appearance.
- **Dependencies:** ARE-323, PER-006, THM-001, TWF-001.
- **Acceptance:**
  - [ ] Denied location falls back (handler test).
  - [ ] Override persists until next switch (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### THB-004 Per-surface theme exceptions

- **Parent / sub-features:** THB-001.
- **What it does:** focus mode and exam mode can force the dark theme regardless of the global setting, per learner choice.
- **Rules and edge cases:**
  1. Each exception is its own toggle with the surfaces listed.
  2. Exceptions state why: fewer distractions, consistent proctoring conditions.
  3. Exceptions never change contrast below AA; the THB-002 report covers exception states.
  4. The active exception shows on the surface itself with a quick way back to settings.
  5. Exceptions sync per account.
- **Data:** Exception flags in settings store.
- **API and events:** Local rendering.
- **UI:** Exception toggles.
- **Repo placement:** Settings; appearance; focus; exams.
- **Dependencies:** FCS-001, THB-001, THB-002.
- **Acceptance:**
  - [ ] Exception surfaces render dark when enabled (UI test).
  - [ ] Report covers exception state pairs (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.

### THB-005 Theme sharing as code

- **Parent / sub-features:** THB-001.
- **What it does:** a custom theme exports as a short code string others paste to apply, with no accounts or servers involved.
- **Rules and edge cases:**
  1. The code carries token values and a version byte; invalid codes show a plain error.
  2. Applying a code runs the same AA validation as building (THB-001); failing themes apply nothing.
  3. The share sheet copies the code with a one-line explanation.
  4. Codes contain no personal data; the screen says so.
  5. Imported themes save as new themes, never overwriting existing ones.
- **Data:** Theme code format.
- **API and events:** Local.
- **UI:** Share sheet; apply flow.
- **Repo placement:** Settings; appearance.
- **Dependencies:** THB-001, THB-002.
- **Acceptance:**
  - [ ] Round-trip code equals theme values (unit test).
  - [ ] Failing-import theme applies nothing (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
