# 13.59 Language pack settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LPK-001, LPK-002, LPK-003, LPK-004, LPK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LPK-001 UI language list and fallback

- **Parent / sub-features:** LAN-001.
- **What it does:** the UI language picker lists every shipped locale with its completion percent, and untranslated strings fall back to English with no missing-key artifacts.
- **Rules and edge cases:**
  1. Completion percent computes from the translation files at build time, not hand-entered.
  2. Fallback chains are fixed: chosen locale, then English; no intermediate languages.
  3. Missing keys fail CI for English and warn for other locales.
  4. The picker shows each locale name in its own language and in the current UI language.
  5. Locale choice syncs per account and applies without restart.
- **Data:** Locale files; choice in settings store.
- **API and events:** Settings routes; TWF loader.
- **UI:** Language picker.
- **Repo placement:** Settings; language.
- **Dependencies:** LAN-001, TWF-001.
- **Acceptance:**
  - [ ] Missing non-English key renders English (unit test).
  - [ ] Missing English key fails CI (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Research (cldr, icu-cldr plurals).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic is a first-class locale in the picker, not a beta tag.

### LPK-002 Content language preferences

- **Parent / sub-features:** LPK-001.
- **What it does:** content languages (cards, notes, decks) are independent of UI language; the learner lists the languages they study, ordered.
- **Rules and edge cases:**
  1. The ordered list drives dictionary priority (DIC block) and speech voice defaults (SND block).
  2. Any language is addable regardless of UI locale; Arabic study with English UI is a first-class case.
  3. Removing a language never deletes content; it reorders priorities only.
  4. The list shows which features each language has support for (dictionary, speech, grammar cards), honestly.
  5. Grammar card generation (verified buildGrammarCard) keys off this list.
- **Data:** Language list in settings store.
- **API and events:** Settings routes; language module.
- **UI:** Content language list.
- **Repo placement:** Settings; language.
- **Dependencies:** DIC-001, LPK-001, SND-001.
- **Acceptance:**
  - [ ] Priority order drives dictionary lookup order (unit test).
  - [ ] Removal leaves content intact (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (language verified); research (arabic dictionaries).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content support is listed with its real feature coverage.

### LPK-003 Per-language text direction override

- **Parent / sub-features:** LPK-002.
- **What it does:** direction is automatic per content (dir auto), with a per-language override for edge cases like mixed-script study material.
- **Rules and edge cases:**
  1. The default is automatic everywhere; the override is per language, not per card.
  2. The override applies to rendering only; stored content never changes.
  3. The settings screen explains the bidi algorithm in one plain sentence and links help (HLP block).
  4. Overrides reset individually.
  5. Review card faces keep their locked dir auto test (verified bidi test) regardless of overrides; overrides apply to editors and lists.
- **Data:** Override map in settings store.
- **API and events:** Local rendering.
- **UI:** Direction overrides.
- **Repo placement:** Settings; language; advanced.
- **Dependencies:** HLP-001, LPK-002, SET-007.
- **Acceptance:**
  - [ ] Override changes rendering only (unit test).
  - [ ] Review faces keep dir auto (existing test stays green).
- **Test plan:** Unit.
- **Sources:** Research (cldr bidi).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry exists because Arabic mixing is the core case.

### LPK-004 Date, number and plural rules per locale

- **Parent / sub-features:** LPK-001.
- **What it does:** each shipped locale uses its CLDR plural categories and number systems; Arabic uses its six-category plural rules exactly (research: icu-cldr plurals).
- **Rules and edge cases:**
  1. Plural strings declare all CLDR categories for the locale; CI fails on missing categories.
  2. Number rendering follows the FMT block's digit-shape setting for Arabic, and locale defaults elsewhere.
  3. The settings screen shows a live sample (numbers, dates, plural sentence) for the chosen locale.
  4. Samples render from the real formatting code, not screenshots.
  5. Deviations from CLDR are forbidden; a failing case is a bug, not a variant.
- **Data:** Locale data files.
- **API and events:** Formatting module.
- **UI:** Locale sample panel.
- **Repo placement:** Settings; language.
- **Dependencies:** ARB-001, FMT-001, LPK-001.
- **Acceptance:**
  - [ ] Arabic plural samples render all six categories (unit test).
  - [ ] CI fails on a missing category (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Research (icu-cldr plurals, cldr numbers).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic rules are verified against CLDR data.

### LPK-005 Language pack update and size

- **Parent / sub-features:** LPK-001.
- **What it does:** translation updates ship with app updates; the settings screen shows each locale's string count and last-update version.
- **Rules and edge cases:**
  1. No runtime download of language packs exists; the screen says updates come with the app.
  2. String counts compute at build time and show per locale.
  3. A community-translation link (Weblate or similar, research: weblate-inventory) points outside the app with a clear it-is-external label.
  4. Locale coverage warnings (LAN block) appear here with their detail.
  5. The screen renders in the current locale, including untranslated-state honesty.
- **Data:** Build metadata.
- **API and events:** Local.
- **UI:** Language pack screen.
- **Repo placement:** Settings; language.
- **Dependencies:** LAN-001, LPK-001.
- **Acceptance:**
  - [ ] Counts match build metadata (unit test).
  - [ ] External link labeled as external (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research (weblate, crowdin inventories).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Screen fully localized.
