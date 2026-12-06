# 13.122 Screen and reading comfort settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SCR-001, SCR-002, SCR-003, SCR-004, SCR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SCR-001 Reading theme variants

- **Parent / sub-features:** THM-001.
- **What it does:** beyond dark and light, reading themes (sepia, low-blue evening) offer as named variants with preview.
- **Rules and edge cases:**
  1. Each variant passes the token AA checks (verified assertAA) in CI.
  2. Variants change palette only; layout and tokens stay identical.
  3. The evening variant states it adjusts palette, not device blue-light settings, which remain OS-level.
  4. Variant choice syncs per account; schedule-based switching links THM scheduling, not duplicated.
  5. Previews render real study content, not abstract swatches.
- **Data:** Theme variant pref.
- **API and events:** Design tokens.
- **UI:** Variant picker.
- **Repo placement:** Settings; appearance.
- **Dependencies:** SCR-002, THM-001, THM-002.
- **Acceptance:**
  - [ ] AA pass per variant (CI test).
  - [ ] Preview with real content (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Variants tested with Arabic content.

### SCR-002 Auto night reading

- **Parent / sub-features:** SCR-001.
- **What it does:** an optional schedule switches to the evening variant at learner-set hours, honoring manual overrides until the next boundary.
- **Rules and edge cases:**
  1. The schedule shows next switch time in the learner's timezone (DTM block).
  2. Manual choice between boundaries holds until the next boundary, stated.
  3. The feature never uses location; schedule is clock-based, stated.
  4. Exam and session surfaces switch at natural boundaries (question change), not mid-answer.
  5. The schedule syncs per account.
- **Data:** Schedule prefs.
- **API and events:** Design tokens.
- **UI:** Schedule settings.
- **Repo placement:** Settings; appearance.
- **Dependencies:** ARE-534, DTM-001, SCR-001, THM-002.
- **Acceptance:**
  - [ ] Boundary behavior (unit test).
  - [ ] Manual hold (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SCR-003 Contrast fine-tuning

- **Parent / sub-features:** SCR-001.
- **What it does:** within each theme, a contrast slider adjusts text-to-background separation while AA floors hold.
- **Rules and edge cases:**
  1. The slider never goes below AA; the floor states on the control (verified assertAA enforces).
  2. The setting previews on real text samples in both scripts.
  3. The adjustment composes with system accessibility contrast settings, stated.
  4. The value syncs per account.
  5. Reset-to-theme-default exists per theme.
- **Data:** Contrast adjustment pref.
- **API and events:** Design tokens.
- **UI:** Contrast slider.
- **Repo placement:** Settings; appearance; accessibility.
- **Dependencies:** ACC-003, SCR-001, TDS-001.
- **Acceptance:**
  - [ ] Floor enforced (unit test).
  - [ ] Composition with OS setting (UI test where supported).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic samples in preview.

### SCR-004 Image dimming in dark themes

- **Parent / sub-features:** SCR-001.
- **What it does:** dark themes offer media dimming for study images; the level sets per learner with per-image override.
- **Rules and edge cases:**
  1. The default level states its percentage.
  2. Per-image override lives in the media viewer (MED-003) as a temporary toggle.
  3. Dimming never applies to exam media (ARE-445 renders as authored), stated.
  4. The setting states it affects display only; files stay original.
  5. The level syncs per account.
- **Data:** Dimming pref.
- **API and events:** Media pipeline.
- **UI:** Dimming settings.
- **Repo placement:** Settings; appearance; media.
- **Dependencies:** ARE-445, MED-003, SCR-001.
- **Acceptance:**
  - [ ] Exam exemption (unit test).
  - [ ] Override temporary (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SCR-005 Outdoor and bright-light mode

- **Parent / sub-features:** SCR-001.
- **What it does:** a high-contrast outdoor mode boosts separation and weight for bright environments, togglable per session from the study surface.
- **Rules and edge cases:**
  1. The mode is a session-level toggle plus a settings default, both listed.
  2. The mode passes AAA where the palette allows; the actual level states honestly.
  3. The mode composes with reading themes, listed in the matrix.
  4. Quick toggle exists on the study surface (QCK block conventions).
  5. The mode never changes content, only presentation, stated.
- **Data:** Mode prefs.
- **API and events:** Design tokens.
- **UI:** Outdoor mode toggle.
- **Repo placement:** Settings; appearance; study.
- **Dependencies:** QCK-001, SCR-001, SCR-003.
- **Acceptance:**
  - [ ] Session toggle works (UI test).
  - [ ] Honest level statement (copy check).
- **Test plan:** UI; copy check.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
