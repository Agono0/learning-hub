# 13.117 Normalization display settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NRM-001, NRM-002, NRM-003, NRM-004, NRM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NRM-001 Search normalization transparency

- **Parent / sub-features:** IND-003.
- **What it does:** learners see which normalizations apply to their searches per language, with the option to search exact-match.
- **Rules and edge cases:**
  1. The search UI offers an exact-match toggle per query; its state shows clearly.
  2. The normalization list links the pipeline display (IND-003).
  3. Exact-match still applies case and whitespace folding; the toggle copy states what stays applied.
  4. Result counts never mix normalized and exact modes silently; the mode labels the results.
  5. The toggle state is per session, not synced.
- **Data:** Toggle state per session.
- **API and events:** Search module.
- **UI:** Exact-match toggle.
- **Repo placement:** Search surfaces.
- **Dependencies:** IND-003, NRM-002, SRH-001, SRH-002.
- **Acceptance:**
  - [ ] Mode labeling (UI test).
  - [ ] Exact-match semantics (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic normalizations listed by name.

### NRM-002 Stored-content integrity

- **Parent / sub-features:** NRM-001.
- **What it does:** normalization never alters stored content; the docs and the pipeline screen state this guarantee with its test coverage.
- **Rules and edge cases:**
  1. A fixture test proves stored text round-trips byte-identical through indexing.
  2. The guarantee statement appears in the pipeline display and the search help article.
  3. Any future feature that rewrites content (for example diacritic cleanup tools) is a separate explicit action, never indexing.
  4. Exports always carry original text, stated in export docs (RWS block).
  5. The guarantee holds across sync (SYN block), stated.
- **Data:** None.
- **API and events:** Search module.
- **UI:** Guarantee statements.
- **Repo placement:** Settings; help; docs.
- **Dependencies:** NRM-001, RWS-001, SYN-001.
- **Acceptance:**
  - [ ] Round-trip fixture test (CI test).
  - [ ] Statement present (copy check).
- **Test plan:** CI; copy check.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### NRM-003 Answer-matching normalization display

- **Parent / sub-features:** NRM-001.
- **What it does:** where typed-answer matching normalizes (verified normalizeForMatch), the learner-facing help states what differences are ignored.
- **Rules and edge cases:**
  1. The help article lists the folding steps (diacritics, alef forms, tatweel, case) per language.
  2. Practice feedback shows the normalized comparison on demand, never by default clutter.
  3. Exam questions define their own matching strictness (ARE-076); the help states exams may differ.
  4. The matching pipeline version notes in release notes when it changes (UPG-003).
  5. Examples in help use real word pairs in both scripts.
- **Data:** None.
- **API and events:** Language module; speech-text.
- **UI:** Help article; feedback detail.
- **Repo placement:** Help; study.
- **Dependencies:** ARE-076, NRM-001, UPG-003.
- **Acceptance:**
  - [ ] Help list matches code (CI test).
  - [ ] Feedback detail renders (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (speech-text verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### NRM-004 Sort order display

- **Parent / sub-features:** NRM-001.
- **What it does:** lists sorted by name use the locale's collation; the sort settings show the collation in effect with a sample sorted list.
- **Rules and edge cases:**
  1. Arabic collation follows CLDR Arabic ordering, sourced and stated.
  2. Mixed-script lists state their interleaving rule (by collation key, not script grouping) with a sample.
  3. The learner picks surname-first or natural order for name lists where applicable.
  4. The sample list is editable so learners test their own words.
  5. The setting syncs per account.
- **Data:** Sort prefs.
- **API and events:** Language module.
- **UI:** Sort settings.
- **Repo placement:** Settings; language.
- **Dependencies:** FMT-001, NRM-001.
- **Acceptance:**
  - [ ] Collation correct vs CLDR (unit test).
  - [ ] Sample sorting live (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### NRM-005 Copy and export normalization

- **Parent / sub-features:** NRM-001.
- **What it does:** copying text from the app copies original text; any normalization-on-copy option is explicit and default-off.
- **Rules and edge cases:**
  1. The copy behavior states in the clipboard settings area.
  2. The optional normalize-on-copy lists exactly what it changes, for learners who paste into strict systems.
  3. Exports never normalize (NRM-002); the option affects clipboard only.
  4. The option is per device.
  5. The setting exists because past learners asked for strict-system pasting; the docs say so plainly.
- **Data:** Copy pref on device.
- **API and events:** Language module.
- **UI:** Copy settings.
- **Repo placement:** Settings; language; advanced.
- **Dependencies:** NRM-001, NRM-002.
- **Acceptance:**
  - [ ] Original text copies by default (unit test).
  - [ ] Option behavior exact (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.
