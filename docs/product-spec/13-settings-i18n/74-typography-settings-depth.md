# 13.74 Typography settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TYP-001, TYP-002, TYP-003, TYP-004, TYP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TYP-001 Arabic font choice

- **Parent / sub-features:** ARB-001.
- **What it does:** the learner picks the Arabic typeface from a small bundled set: system default, a Naskh option and a Kufi-flavored display option for titles only.
- **Rules and edge cases:**
  1. Bundled fonts ship with the app; nothing downloads at runtime.
  2. The picker previews the learner's own card text in each face, including diacritics.
  3. The display face applies to titles only; body text always uses a text face, stated in the picker.
  4. Missing-glyph fallbacks are listed per face honestly.
  5. The choice syncs per account.
- **Data:** Font choice in settings store; bundled font files.
- **API and events:** Local rendering.
- **UI:** Font picker; preview.
- **Repo placement:** Settings; appearance.
- **Dependencies:** ARB-001, RDS-001, THM-001.
- **Acceptance:**
  - [ ] Diacritics render on all faces (manual check).
  - [ ] Preview uses real content (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Research (cldr, diacritics keyboard).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This is a core Arabic experience entry.

### TYP-002 Text size scale

- **Parent / sub-features:** TYP-001.
- **What it does:** app text scales from 85 to 140 percent (`proposal`) independently of the OS setting, with an option to follow the OS.
- **Rules and edge cases:**
  1. Follow-OS is the default; the custom scale overrides it when set.
  2. The scale previews live with Arabic and Latin samples at body and title sizes.
  3. Layout tests run at both extremes in CI; clipping is a failure.
  4. Exam question scale (ARE-325) multiplies on top and states so.
  5. The setting syncs per account.
- **Data:** Scale value in settings store.
- **API and events:** Local rendering.
- **UI:** Scale slider; preview.
- **Repo placement:** Settings; appearance; accessibility.
- **Dependencies:** ACC-001, ARE-325, TYP-001.
- **Acceptance:**
  - [ ] No clipping at 140 percent (CI test).
  - [ ] Follow-OS tracks OS changes (manual check).
- **Test plan:** CI; manual.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic sample includes diacritics and tall letters.

### TYP-003 Line height and diacritics

- **Parent / sub-features:** TYP-001.
- **What it does:** a generous line-height option prevents diacritic clipping for fully-vocalized Arabic text.
- **Rules and edge cases:**
  1. The option increases line height by 20 percent (`proposal`) on Arabic runs only; Latin text is unaffected.
  2. The settings screen explains when to use it with a vocalized sample.
  3. Card faces, notes and exam questions all honor it.
  4. The option combines with text scale (TYP-002) multiplicatively and stays within layout tests.
  5. The choice syncs per account.
- **Data:** Line-height flag in settings store.
- **API and events:** Local rendering.
- **UI:** Toggle; sample.
- **Repo placement:** Settings; appearance; language.
- **Dependencies:** ARB-001, TYP-002.
- **Acceptance:**
  - [ ] Vocalized sample unclipped (manual check).
  - [ ] Latin metrics unchanged (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Research (diacritics keyboard, cldr).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Built for vocalized Quranic and pedagogical text.

### TYP-004 Digit rendering in context

- **Parent / sub-features:** FMT-001.
- **What it does:** a live sample screen shows how digits render under the current digit-shape setting (ARB block) across contexts: cards, stats, dates, timers.
- **Rules and edge cases:**
  1. Each context renders from the real formatting code with the current settings.
  2. The screen states which contexts follow the OS (for example lock screen) and cannot be overridden.
  3. Mixed-script numbers (Arabic text with Latin digits) show their behavior explicitly.
  4. Changing the digit setting updates all samples live.
  5. The screen links the FMT and ARB settings directly.
- **Data:** None.
- **API and events:** Formatting module.
- **UI:** Sample screen.
- **Repo placement:** Settings; language.
- **Dependencies:** ARB-001, FMT-001, TYP-001.
- **Acceptance:**
  - [ ] Samples match formatter output (unit test).
  - [ ] OS-bound contexts listed (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research (cldr numbers).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic-Indic versus Latin digits demonstrated side by side.

### TYP-005 Monospace and code display

- **Parent / sub-features:** TYP-001.
- **What it does:** code spans and preformatted blocks render in the bundled monospace face with a size offset setting.
- **Rules and edge cases:**
  1. The monospace face covers Latin fully; Arabic in code blocks falls back to the text face, stated in help.
  2. The size offset ranges minus 2 to plus 2 points (`proposal`) relative to body text.
  3. Code blocks scroll horizontally, never wrap mid-token.
  4. The offset syncs per account.
  5. Help documents the Arabic fallback honestly (HLP block).
- **Data:** Offset value in settings store.
- **API and events:** Local rendering.
- **UI:** Offset slider; sample.
- **Repo placement:** Settings; appearance; advanced.
- **Dependencies:** HLP-001, TYP-001.
- **Acceptance:**
  - [ ] No mid-token wrap on fixtures (UI test).
  - [ ] Arabic fallback renders legibly (manual check).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fallback behavior documented.
