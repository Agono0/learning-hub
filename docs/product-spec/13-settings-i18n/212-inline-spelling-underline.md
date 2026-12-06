# 13.212 Inline spelling underline display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NTX-001, NTX-002, NTX-003, NTX-004, NTX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NTX block: the inline spelling underlines while typing, the correction menu, language detection and the personal dictionary handoff. Dictionary content lives in the DIC block; this file covers the underline surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NTX-001 Underline behavior contract

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Spelling.
- **What it does:** misspellings underline inline while typing; the underline marks, never auto-corrects, and respects a per-device on/off choice.
- **Rules and edge cases:**
  1. Underlines appear as the platform's standard spelling indicator style, documented.
  2. Nothing auto-corrects without the learner choosing a correction, enforced.
  3. The feature toggles in settings; default on, tested.
  4. Underlines update as text edits, never persisting marks on corrected words, tested.
  5. Code and formula blocks never underline, enforced.
- **Data:** Per-device feature flag.
- **API and events:** Platform spellcheck.
- **UI:** Inline underlines.
- **Repo placement:** All text editors.
- **Dependencies:** EDT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Underline rendering (UI tests).
  - [ ] No auto-correct (code review check).
- **Test plan:** UI; code review.
- **Sources:** Platform spellcheck knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic underlines render correctly with RTL text.

### NTX-002 Correction menu

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Spelling.
- **What it does:** activating an underlined word offers corrections, an ignore action and an add-to-dictionary action; the menu is small and ordered.
- **Rules and edge cases:**
  1. The menu offers up to a documented number of suggestions, then ignore-once and add-to-dictionary, tested.
  2. Add-to-dictionary hands the word to the personal dictionary (DIC rules) with a confirmation, tested.
  3. Ignore-once clears the mark for this session only, documented.
  4. The menu works identically by pointer and keyboard (KBD rules), tested.
  5. Suggestions never send text anywhere; checking is on-device per the platform, documented.
- **Data:** None.
- **API and events:** Platform spellcheck.
- **UI:** Correction menu.
- **Repo placement:** All text editors.
- **Dependencies:** DIC-001, KBD-001, NTX-001.
- **Acceptance:**
  - [ ] Menu contents (UI test).
  - [ ] Dictionary handoff (unit test).
- **Test plan:** UI; unit.
- **Sources:** Platform spellcheck knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Menu labels localize; suggestions render RTL-correct.

### NTX-003 Language detection per paragraph

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Spelling.
- **What it does:** spellcheck follows the paragraph's language, detected or set; mixed-language documents check each paragraph against its own language.
- **Rules and edge cases:**
  1. Paragraph language detects automatically per platform capability; the learner can set it explicitly per paragraph, documented.
  2. Arabic and English paragraphs check against their own dictionaries in one document, tested.
  3. Explicitly set paragraph language wins over detection, tested.
  4. The language used for a paragraph is visible in the correction menu, tested.
  5. Dialect-specific checking follows the dictionary settings (DIC rules); the app never guesses dialects, documented.
- **Data:** Paragraph language attribute.
- **API and events:** Platform spellcheck.
- **UI:** Correction menu.
- **Repo placement:** All text editors.
- **Dependencies:** DIC-001, LAN-001, NTX-001.
- **Acceptance:**
  - [ ] Per-paragraph checking (UI tests).
  - [ ] Explicit override (UI test).
- **Test plan:** UI.
- **Sources:** Platform spellcheck knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic checking uses the platform's Arabic dictionary; dialect choice stays with the learner.

### NTX-004 Underline display limits

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Spelling.
- **What it does:** the underline is a suggestion aid with stated limits: it marks probable errors and stays silent about correctness claims.
- **Rules and edge cases:**
  1. The docs state the checker marks probable errors and can be wrong, especially with names and dialect words.
  2. No correctness score or writing-quality judgment ever displays, enforced.
  3. Underlines never render in reading view, exports or print, enforced.
  4. Shared documents show underlines per the viewer's own setting, never embedded in the content (SHS rules), tested.
  5. The docs route persistent false marks to adding the word to the personal dictionary.
- **Data:** None.
- **API and events:** None.
- **UI:** Underlines.
- **Repo placement:** All editors; help.
- **Dependencies:** DIC-001, NTX-001, SHS-001.
- **Acceptance:**
  - [ ] Editor-only rendering (code review check).
  - [ ] Viewer-side setting (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### NTX-005 Underline accessibility

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Spelling.
- **What it does:** spelling marks are available to assistive tech as text attributes, not color or underline alone.
- **Rules and edge cases:**
  1. Misspellings expose to assistive tech through the platform's misspelled-text attribute, tested.
  2. The underline meets contrast rules and pairs with the platform style, never color alone (ACC rules), tested.
  3. The correction menu announces its suggestions with positions, tested.
  4. High-contrast modes keep the marks visible, tested.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** Platform spellcheck.
- **UI:** Underlines; menu.
- **Repo placement:** All editors.
- **Dependencies:** ACC-002, NTX-001, NTX-002.
- **Acceptance:**
  - [ ] Attribute exposure (manual scripted pass).
  - [ ] Contrast (design token check).
- **Test plan:** Manual; token check.
- **Sources:** WCAG knowledge; platform guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.
