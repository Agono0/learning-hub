# 13.157 Accent palette customization (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PLT-001, PLT-002, PLT-003, PLT-004, PLT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PLT block: learner-chosen accent palettes on top of themes, with contrast validation through design-tokens.ts (contrastRatio, assertAA). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PLT-001 Accent choice model

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Accent.
- **What it does:** the learner picks an accent palette from curated sets or a custom hue; the accent applies to interactive highlights across themes.
- **Rules and edge cases:**
  1. Curated sets ship per theme (light and dark variants), documented.
  2. A custom hue derives its scale through the design-tokens pipeline; every derived step validates contrast (contrastRatio) before it can apply.
  3. The accent never changes text colors, only accents, stated.
  4. The choice persists per device with a sync opt-in.
  5. The choice applies immediately with a preview before saving.
- **Data:** Per-device accent rows.
- **API and events:** design-tokens.ts pipeline.
- **UI:** Accent picker with preview.
- **Repo placement:** Settings -> Appearance -> Accent.
- **Dependencies:** SYN-001, THM-001, TYP-001.
- **Acceptance:**
  - [ ] Contrast validation before apply (unit test).
  - [ ] Preview before save (UI test).
- **Test plan:** Unit; UI.
- **Sources:** design-tokens.ts anchor; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PLT-002 Contrast guard and fallbacks

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Accent.
- **What it does:** when a custom hue cannot meet contrast at any derived step, the picker states the problem and offers the nearest valid alternatives.
- **Rules and edge cases:**
  1. The guard runs assertAA on the derived scale against each surface it will render on.
  2. Failure messaging is factual: which surface fails and the ratio achieved versus required.
  3. Nearest-valid alternatives compute and render as suggestions.
  4. The learner can never force an invalid accent; there is no override switch, stated.
  5. The guard re-runs when the theme changes under a custom accent.
- **Data:** Derived scale cache.
- **API and events:** design-tokens.ts pipeline.
- **UI:** Guard messaging.
- **Repo placement:** Settings -> Appearance -> Accent.
- **Dependencies:** PLT-001, THM-002.
- **Acceptance:**
  - [ ] No override path (code review check).
  - [ ] Re-run on theme change (unit test).
- **Test plan:** Code review; unit.
- **Sources:** design-tokens.ts anchor; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PLT-003 Per-surface accent exceptions

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Accent.
- **What it does:** certain surfaces never take the custom accent by design: danger actions, exam integrity markers, and accessibility focus rings keep their fixed colors.
- **Rules and edge cases:**
  1. The exception list is fixed and documented in help; it is not learner-configurable.
  2. Focus rings keep the platform-visible high-contrast color, stated (ACC rules).
  3. Danger actions keep the danger token (MNU-005).
  4. The exception list renders in the accent settings as an info note.
  5. A UI test matrix asserts exceptions across themes.
- **Data:** None.
- **API and events:** design-tokens.ts pipeline.
- **UI:** Info note.
- **Repo placement:** Settings -> Appearance -> Accent.
- **Dependencies:** ACC-002, MNU-005, PLT-001.
- **Acceptance:**
  - [ ] Exception matrix (UI test set).
  - [ ] Invariant list (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PLT-004 Accent in charts and data surfaces

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Accent.
- **What it does:** data surfaces (charts, boards) use a categorical palette derived independently of the accent, so accent changes never recolor data meaning.
- **Rules and edge cases:**
  1. Categorical palettes come from design tokens with their own contrast validation.
  2. The accent applies to chrome highlights on data surfaces, never to data series, stated.
  3. The docs state data colors are semantic (fixed meaning), accents are decorative.
  4. Color-independent encoding (labels, patterns) remains regardless of palette, per ACC rules.
  5. The rule holds across exports and print.
- **Data:** None.
- **API and events:** design-tokens.ts pipeline.
- **UI:** Data surface rendering.
- **Repo placement:** Stats surfaces; exports.
- **Dependencies:** ACC-004, BRD-001, PLT-001.
- **Acceptance:**
  - [ ] Series-color invariance (code review check).
  - [ ] Non-color encoding (UI test).
- **Test plan:** Code review; UI.
- **Sources:** WCAG knowledge; design-tokens.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PLT-005 Accent reset and theme coupling

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Accent.
- **What it does:** resetting the accent restores the theme's default; switching themes keeps the custom accent only where it validates on the new theme.
- **Rules and edge cases:**
  1. Reset is one action with immediate effect, logged nowhere (pure display state).
  2. On theme switch, an invalid accent falls back to the theme default with a notice; the custom hue stays stored for the original theme, documented.
  3. The notice states the fallback and the reason.
  4. Per-theme accent storage means switching back restores the custom accent.
  5. The behavior documents in the accent settings.
- **Data:** Per-theme accent storage.
- **API and events:** design-tokens.ts pipeline.
- **UI:** Reset action; fallback notice.
- **Repo placement:** Settings -> Appearance -> Accent.
- **Dependencies:** PLT-001, PLT-002, THM-001.
- **Acceptance:**
  - [ ] Per-theme storage (unit test).
  - [ ] Fallback notice (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
