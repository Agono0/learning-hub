# 13.96 RTL layout engine settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RTL-001, RTL-002, RTL-003, RTL-004, RTL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RTL-001 Direction resolution per surface

- **Parent / sub-features:** ARB-001.
- **What it does:** every surface resolves its direction from the locale and content rules, with a documented order of decisions.
- **Rules and edge cases:**
  1. The resolution order is: explicit content direction, then content language detection where enabled (ARB-004), then locale default.
  2. Chrome (navigation, toolbars) always follows locale direction, never content direction.
  3. Mixed-direction strings use bidi isolation so numbers and Latin names never flip their neighbors.
  4. The decision table ships in the docs and each case has a UI test.
  5. Dev tools (DVO block) can overlay the resolved direction per element for debugging.
- **Data:** None; resolution is computed.
- **API and events:** Language module; design tokens.
- **UI:** Direction overlay.
- **Repo placement:** Global; advanced.
- **Dependencies:** ARB-001, ARB-004, DVO-001, TDS-001.
- **Acceptance:**
  - [ ] Decision table cases pass (UI test set).
  - [ ] Isolation verified on fixture strings (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (language, design tokens verified); research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [~] RTL rendering exists; [ ] documented resolution.
- **Arabic and RTL:** This entry is the Arabic-relevant core.

### RTL-002 Icon and asset mirroring policy

- **Parent / sub-features:** RTL-001.
- **What it does:** icons mirror only when they express direction (arrows, progress); a manifest declares each icon's mirroring.
- **Rules and edge cases:**
  1. The manifest lives beside the icon set and CI fails on undeclared icons.
  2. Logos, media controls and brand marks never mirror.
  3. Third-party assets declare their mirroring at import.
  4. The setting screen shows examples so reviewers can check the policy visually.
  5. Custom themes (THM block) inherit the manifest and can view it, never edit core entries.
- **Data:** Icon mirroring manifest.
- **API and events:** Design tokens.
- **UI:** Mirroring examples screen.
- **Repo placement:** Global; settings; about-adjacent.
- **Dependencies:** RTL-001, THM-001.
- **Acceptance:**
  - [ ] CI catches undeclared icon (CI test).
  - [ ] Examples render (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design; research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring policy validated in Arabic locale.

### RTL-003 Numeral system choice

- **Parent / sub-features:** ARB-002.
- **What it does:** the learner picks Western digits or Eastern Arabic digits per app, per surface class (content vs UI counts).
- **Rules and edge cases:**
  1. The choice applies per surface class: study content, UI counters, and statistics can differ, each stated.
  2. IDs, codes and version strings always render Western digits regardless of choice.
  3. The choice syncs per account.
  4. Previews in settings show a live sample with dates, counts and a timer.
  5. Exports state the numeral system used so recipients can interpret values.
- **Data:** Numeral prefs in settings store.
- **API and events:** Language module.
- **UI:** Numeral settings with preview.
- **Repo placement:** Settings; language.
- **Dependencies:** ARB-002, FMT-001, RTL-001.
- **Acceptance:**
  - [ ] Per-class application (UI test).
  - [ ] IDs never convert (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (language verified); research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### RTL-004 Mixed-script input fields

- **Parent / sub-features:** RTL-001.
- **What it does:** input fields handle mixed Arabic and Latin entry with correct caret behavior and placeholder alignment.
- **Rules and edge cases:**
  1. Carets move per Unicode bidi rules; no custom caret math exists anywhere.
  2. Placeholders align to the field's resolved direction.
  3. Validation messages (TYP-004) render in the field's direction with isolation.
  4. Autocorrect and suggestions never reorder characters across direction boundaries.
  5. The behavior has fixture tests covering Arabic-English-number mixes.
- **Data:** None.
- **API and events:** Language module.
- **UI:** Input components.
- **Repo placement:** Global.
- **Dependencies:** RTL-001, TYP-004.
- **Acceptance:**
  - [ ] Fixture strings behave (unit test).
  - [ ] Placeholder alignment (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### RTL-005 RTL regression guardrails

- **Parent / sub-features:** RTL-001.
- **What it does:** CI screenshot tests render key screens in both locales and fail on direction regressions.
- **Rules and edge cases:**
  1. The screen set covers navigation, study, editor, stats and settings at minimum.
  2. Failures diff against stored baselines and name the element whose direction changed.
  3. Baselines update only through a reviewed PR step, never automatically.
  4. The suite runs on docs-visible UI changes, not every commit, stated in CI config.
  5. The guardrail list lives with the theme system docs (TDS block).
- **Data:** Baseline images; CI config.
- **API and events:** CI.
- **UI:** None directly.
- **Repo placement:** CI; global.
- **Dependencies:** TDS-001, THM-001, RTL-001.
- **Acceptance:**
  - [ ] Suite fails on injected regression (CI test).
  - [ ] Baseline update gated (CI config check).
- **Test plan:** CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic baselines required.
