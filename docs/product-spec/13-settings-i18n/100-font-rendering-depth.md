# 13.100 Font rendering depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FNT-001, FNT-002, FNT-003, FNT-004, FNT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FNT-001 Bundled font policy

- **Parent / sub-features:** ARB-003.
- **What it does:** Arabic and Latin fonts bundle with the app so rendering never depends on network or system fonts.
- **Rules and edge cases:**
  1. The bundle includes at least one Arabic face with full diacritic coverage, named in ABT-005 attributions.
  2. Font files count in the storage report (STG-001) under their own line.
  3. Updates to fonts note in release notes (UPG-003) when metrics change line breaks.
  4. System-font fallback exists as a setting with a warning about inconsistent diacritic rendering.
  5. Font licenses appear in the license list (LGL-005).
- **Data:** Font assets; font config.
- **API and events:** Design tokens.
- **UI:** Font settings.
- **Repo placement:** Settings; appearance.
- **Dependencies:** ABT-005, ARB-003, LGL-005, STG-001, UPG-003.
- **Acceptance:**
  - [ ] Offline render correct (UI test).
  - [ ] Attribution present (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (design tokens verified); research arabic-dictionaries-inventory-08 (typography notes).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### FNT-002 Diacritic rendering controls

- **Parent / sub-features:** FNT-001.
- **What it does:** settings control diacritic display density for Arabic study text: full, reduced (learner-chosen rules), or hidden.
- **Rules and edge cases:**
  1. Reduced mode lists exactly which marks it drops, and the rules are learner-editable presets.
  2. The choice applies per surface class (study cards, dictionary, exams) independently.
  3. Exam content always renders as authored regardless of the learner's density setting, stated in exam copy.
  4. Read-aloud (speech module) always sees full text; density affects display only.
  5. The setting previews live on a sample verse of study text.
- **Data:** Density prefs per surface class.
- **API and events:** Language module; design tokens.
- **UI:** Density settings with preview.
- **Repo placement:** Settings; language; appearance.
- **Dependencies:** ARB-003, FNT-001.
- **Acceptance:**
  - [ ] Per-class application (UI test).
  - [ ] Exam rendering unaffected (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (language verified); research diacritics-keyboard-inventory-09.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### FNT-003 Text scaling engine

- **Parent / sub-features:** ACC-003.
- **What it does:** text scales per surface class from 80 to 200 percent with layout integrity checks at the extremes.
- **Rules and edge cases:**
  1. Scaling uses the design tokens' type scale multipliers, never ad-hoc pixel overrides.
  2. At 200 percent, the CI screenshot suite (RTL-005) validates no truncation on key screens.
  3. Scaling applies live without restart.
  4. Per-class choices (content vs UI) set separately, each with preview.
  5. The OS text-size setting composes with the app's, and the settings screen shows the combined result.
- **Data:** Scale prefs in settings store.
- **API and events:** Design tokens.
- **UI:** Scale settings.
- **Repo placement:** Settings; accessibility; appearance.
- **Dependencies:** ACC-003, FNT-001, RTL-005, TDS-001.
- **Acceptance:**
  - [ ] Extremes hold layout (CI screenshot test).
  - [ ] Live application (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic metrics validated at 200 percent.

### FNT-004 Line height and readability presets

- **Parent / sub-features:** FNT-001.
- **What it does:** readability presets (compact, standard, relaxed) adjust line height and paragraph spacing per locale with Arabic-tuned defaults.
- **Rules and edge cases:**
  1. Arabic presets ship with taller line height defaults, stated in the preset descriptions.
  2. Presets are starting points; a custom slider exists per class after choosing one.
  3. Presets apply per surface class like scaling (FNT-003).
  4. The preview shows running text, not single words, in both scripts.
  5. Preset choice syncs; custom values stay per device, stated.
- **Data:** Readability prefs.
- **API and events:** Design tokens.
- **UI:** Preset picker with preview.
- **Repo placement:** Settings; appearance; accessibility.
- **Dependencies:** FNT-001, FNT-003.
- **Acceptance:**
  - [ ] Arabic defaults taller (unit test vs tokens).
  - [ ] Per-class application (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04 (line-height guidance).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### FNT-005 Font fallback chain documentation

- **Parent / sub-features:** FNT-001.
- **What it does:** the app documents its font fallback chain per script and exposes the resolved font in the debug overlay.
- **Rules and edge cases:**
  1. The chain lists bundled faces first, then named system faces per platform, then generic.
  2. The debug overlay (DVO block) shows which face actually rendered selected text.
  3. Missing-glyph reports (tofu) surface in the debug overlay with the codepoint list.
  4. The chain documentation lives with the design tokens docs (TDS-001).
  5. Fallback changes note in release notes when they alter rendering.
- **Data:** Fallback chain config.
- **API and events:** Design tokens.
- **UI:** Debug overlay fields.
- **Repo placement:** Settings; advanced; docs.
- **Dependencies:** DVO-001, FNT-001, TDS-001, UPG-003.
- **Acceptance:**
  - [ ] Overlay shows resolved face (UI test).
  - [ ] Chain doc matches code (CI test).
- **Test plan:** UI; CI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic chain validated with diacritics fixtures.
