# 16.6 Accessible content, Arabic and RTL behavior in the shell

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `packages/core/tests/commands-registry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap3-rtl-arabic-locale.md` and `../research/cldr-arabic-numbers-dates-bidi-04.md` are the lane 13 sources; this file covers only the shell and accessibility side and defers locale policy to area 13. `apps/web/app/layout.tsx` hardcodes `lang="en"` today, which is the starting point for ARS-001.

### ARS-001 Document language and direction from the locale

- **Parent / sub-features:** ARS-000 shell locale. Children ARS-002 mixed direction, ARS-003 numerals.
- **What it does:** The document element carries the real language and direction of the interface, and each region declares its own language when it differs, so a screen reader uses the right voice.
- **Rules and edge cases:**
  1. `<html lang>` and `dir` come from the active locale, not from a constant.
  2. A user content block declares its own `lang` when it differs from the interface, detected at write time and overridable per block.
  3. A change of locale updates `lang` and `dir` without a reload and re-announces the page language once.
  4. A print or export carries the same attributes as the screen.
  5. The service worker cached shell does not serve the wrong direction after a locale change.
- **Data:** locale in the settings JSON.
- **API and events:** locale change event `i18n.locale.changed`.
- **UI:** no new screen; the effect is visible in layout and in the accessibility tree.
- **Repo placement:** `apps/web/app/layout.tsx` (existing, `lang="en"` hardcoded today), `apps/web/src/lib/locale.ts` (new), tests `apps/web/tests/document-lang.test.ts` (new).
- **Dependencies:** I18N-001, area 13.
- **Acceptance:**
  - [ ] `lang` and `dir` match the active locale.
  - [ ] A mixed language page marks each region.
  - [ ] A locale change updates both attributes without reload.
  - [ ] The offline shell serves the right direction.
- **Test plan:** DOM assertion per locale, manual with an Arabic screen reader, cache test after a locale switch.
- **Sources:** our design; the hardcoded attribute is verified in `apps/web/app/layout.tsx`.
- **Baseline:** `[~]` layout hardcodes `lang="en"`; nothing reads the locale.
- **Arabic and RTL:** this entry is the base for all Arabic behavior in the shell.

### ARS-002 Mixed direction text inside a field

- **Parent / sub-features:** ARS-001.
- **What it does:** A field or block holding Arabic and Latin text keeps each run in its own direction, and the caret moves in logical order so editing does not jump.
- **Rules and edge cases:**
  1. Direction of a paragraph comes from its first strong character, with a manual override per block.
  2. A URL, code span, hashtag or number inside Arabic text renders as an isolated LTR run.
  3. Selecting across a direction boundary selects the logical text, and copy preserves it.
  4. The caret at a boundary lands where the pointer is, tested with a click at the boundary pixel.
  5. A block override is stored with the block and survives a round trip through markdown export.
- **Data:** `block.dir` enum `auto|ltr|rtl` (new column or block attribute).
- **API and events:** none.
- **UI:** block menu with a direction submenu and a keyboard shortcut.
- **Repo placement:** `apps/web/src/components/Editor.tsx` (existing, verify), `packages/core/src/text/bidi.ts` (new), tests `packages/core/tests/bidi.test.ts` (new).
- **Dependencies:** ARS-001, area 02.
- **Acceptance:**
  - [ ] A URL inside Arabic text is isolated.
  - [ ] A block override survives markdown export and import.
  - [ ] Caret placement at a boundary matches the click position.
  - [ ] Copy of a mixed selection preserves logical order.
- **Test plan:** unit over bidi fixtures, e2e caret test with synthetic clicks, manual on iOS and Android.
- **Sources:** our design; bidi behavior follows the Unicode bidi algorithm, not a vendor implementation.
- **Baseline:** `[ ]` no bidi helper or block override exists.
- **Arabic and RTL:** this entry is the mixed direction rule for the editor and every field.

### ARS-003 Arabic numerals and digit shaping

- **Parent / sub-features:** ARS-001.
- **What it does:** Numbers render in the numeral system the locale expects, with a per-user choice between Arabic-Indic and Western digits, and identifiers never change shape.
- **Rules and edge cases:**
  1. Default for `ar-EG` is Arabic-Indic digits; default for `ar` with a Latin-content preference is Western digits, chosen in settings.
  2. IDs, URLs, version numbers, shortcut keys and code always use Western digits regardless of locale.
  3. A number field accepts both numeral systems on input and normalizes on save.
  4. Percentages, dates and times follow the same choice as plain numbers.
  5. A test renders 20 number formats in both systems and compares against fixtures.
- **Data:** `locale.numerals` enum `arabic_indic|western`.
- **API and events:** rides the locale change event.
- **UI:** a numerals choice under language settings with a live sample.
- **Repo placement:** `apps/web/src/lib/numbers.ts` (new), tests `apps/web/tests/numerals.test.ts` (new).
- **Dependencies:** ARS-001, area 13.
- **Acceptance:**
  - [ ] Arabic-Indic digits appear in an `ar-EG` interface.
  - [ ] Identifiers stay Western.
  - [ ] A number field accepts both and normalizes.
  - [ ] The 20 format fixtures pass in both systems.
- **Test plan:** unit over the formatter, e2e input test, manual on a device with an Arabic keyboard.
- **Sources:** our design; numeral policy belongs to area 13, this entry is its shell implementation.
- **Baseline:** `[ ]` no number formatting layer exists.
- **Arabic and RTL:** the choice applies to counts, badges, timers and progress labels in the shell.

### ARS-004 Mirroring rules for the shell

- **Parent / sub-features:** ARS-001.
- **What it does:** Layout mirrors in RTL except for content that must not mirror: media controls, charts with a time axis, the ink canvas, code blocks, and progress direction that encodes time.
- **Rules and edge cases:**
  1. Navigation, lists, tables, dialogs and drawers mirror.
  2. A video player keeps play, rewind and forward in their conventional order and mirrors only the panel.
  3. A chart keeps its time axis left to right and labels the axis in the locale language.
  4. The ink canvas never mirrors; strokes are stored in canvas coordinates.
  5. A progress bar fills from the reading start side.
  6. An icon with a direction (arrow, undo) mirrors only when its meaning is directional.
- **Data:** none.
- **API and events:** none.
- **UI:** a mirroring matrix page in the component gallery listing each component and its rule.
- **Repo placement:** `apps/web/app/globals.css` (existing), `apps/web/src/ui/Mirror.tsx` (new), tests `apps/web/tests/mirroring.test.ts` (new).
- **Dependencies:** ARS-001, area 06.
- **Acceptance:**
  - [ ] Every component in the gallery has a mirroring row.
  - [ ] The player controls keep conventional order.
  - [ ] The ink canvas does not mirror.
  - [ ] A directional icon mirrors only by meaning.
- **Test plan:** visual diff of the gallery in both directions, manual review of the matrix.
- **Sources:** our design; the mirroring list follows the platform conventions rather than a vendor.
- **Baseline:** `[ ]` no mirroring matrix exists.
- **Arabic and RTL:** this entry is the shell mirroring rule set.

### ARS-005 Arabic font stack and fallback order

- **Parent / sub-features:** ARS-001, PRF-008.
- **What it does:** Arabic text uses a font stack with a bundled primary, a system fallback and a last resort, so a missing glyph never renders as a box.
- **Rules and edge cases:**
  1. The primary Arabic font covers Arabic, Arabic supplement and Arabic presentation forms used by shaping.
  2. A diacritic-heavy sample is rendered in the test page to check mark positioning.
  3. A missing glyph test string covers Arabic, Persian and Urdu letters that Arabic fonts sometimes omit.
  4. The fallback order is stated in the token file and in the font loading entry.
  5. A user can choose a system font instead of the bundled one.
- **Data:** font tokens in `apps/web/app/globals.css`.
- **API and events:** none.
- **UI:** typography settings with a sample paragraph.
- **Repo placement:** `apps/web/app/globals.css` (existing), fonts in `apps/web/public/fonts` (new), tests `apps/web/tests/arabic-glyphs.test.ts` (new).
- **Dependencies:** PRF-008.
- **Acceptance:**
  - [ ] No box glyph in the three language samples.
  - [ ] Diacritics do not collide with the line above.
  - [ ] The fallback order is documented once.
  - [ ] A system font choice renders without a reload.
- **Test plan:** visual test of three samples, manual review at 3 text sizes.
- **Sources:** our design; glyph coverage depends on the chosen font file, checked at build time.
- **Baseline:** `[ ]` no Arabic font stack exists.
- **Arabic and RTL:** this entry is the font policy for Arabic, Persian and Urdu content.

### ARS-006 Screen reader behavior with Arabic content

- **Parent / sub-features:** A11-005, ARS-001.
- **What it does:** A screen reader reads Arabic interface text with an Arabic voice and switches voice for Latin inserts, and it reads numbers and dates in the chosen system.
- **Rules and edge cases:**
  1. Every Arabic region carries `lang="ar"` or the specific locale, so the reader switches voice.
  2. A Latin product name inside Arabic text is wrapped so it is read with the Latin voice.
  3. A date is read as a date, not as a string of digits, by using the locale format.
  4. A test script covers one learning flow in Arabic with NVDA and one with VoiceOver.
  5. A reader that lacks an Arabic voice reads the text with a fallback and the app does not change behavior.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen; the result is in the reading.
- **Repo placement:** `apps/web/src/lib/locale.ts` (new), tests `apps/web/tests/arabic-lang-tags.test.ts` (new).
- **Dependencies:** ARS-001, A11-005.
- **Acceptance:**
  - [ ] Every Arabic region carries a language tag.
  - [ ] Latin inserts are tagged.
  - [ ] Dates are read as dates in the script.
  - [ ] The script is run per release line.
- **Test plan:** manual scripts with dated results, DOM assertion of tags.
- **Sources:** our design; reader behavior per version is `[unverified]` until the script is run.
- **Baseline:** `[ ]` no Arabic reading script exists.
- **Arabic and RTL:** this entry is the Arabic screen reader rule.

### ARS-007 Arabic input methods and the capture box

- **Parent / sub-features:** ARS-002, area 17.
- **What it does:** The capture box and the editor accept Arabic from a keyboard, a handwriting panel and a dictation engine, and they keep diacritics and the tatweel a user typed.
- **Rules and edge cases:**
  1. Composition events are handled so text is not committed twice when an input method composes.
  2. Diacritics and tatweel are preserved on save and on sync.
  3. A dictation result is inserted at the caret, not at the end.
  4. A keyboard that inserts Arabic-Indic digits in a number field is normalized on save.
  5. The box never auto-corrects Arabic spelling or changes the hamza form the user typed.
- **Data:** none beyond the stored text.
- **API and events:** none.
- **UI:** capture box and editor with a composition-safe input path.
- **Repo placement:** `apps/web/src/components/Editor.tsx` (existing, verify), `apps/web/src/ui/CaptureBox.tsx` (new), tests `apps/web/tests/arabic-input.test.ts` (new).
- **Dependencies:** ARS-002, area 17 QCP.
- **Acceptance:**
  - [ ] Composed text is committed once.
  - [ ] Diacritics survive save and sync.
  - [ ] Dictation inserts at the caret.
  - [ ] No automatic hamza or spelling change.
- **Test plan:** e2e with composition event simulation, manual on Android and iOS Arabic keyboards.
- **Sources:** our design; input method behavior per platform is `[unverified]`.
- **Baseline:** `[ ]` no composition handling exists.
- **Arabic and RTL:** this entry is the Arabic input rule for capture and editing.

### ARS-008 Hijri and Gregorian dates in the shell

- **Parent / sub-features:** ARS-001, area 13.
- **What it does:** Dates in the shell can show Gregorian, Hijri or both, and the choice is per user, never inferred from language or location.
- **Rules and edge cases:**
  1. The default is Gregorian; a user opts into Hijri or both.
  2. Both mode shows the primary date with the secondary in a smaller line, never in a tooltip only.
  3. A date picker offers both calendars when both mode is on.
  4. A due date stores one instant; the calendar is a display choice.
  5. A locale with an Islamic calendar default in the platform is not used to change our default.
  6. A printed or exported document records which calendar was used.
- **Data:** `locale.calendar` enum `gregorian|hijri|both`.
- **API and events:** rides the locale change event.
- **UI:** date picker with a calendar switch, and a settings row.
- **Repo placement:** `apps/web/src/lib/dates.ts` (new), tests `apps/web/tests/hijri-dates.test.ts` (new).
- **Dependencies:** ARS-001, area 13.
- **Acceptance:**
  - [ ] The default stays Gregorian regardless of locale.
  - [ ] Both mode shows both dates without a tooltip.
  - [ ] The picker offers both calendars in both mode.
  - [ ] The export records the calendar.
- **Test plan:** unit over date formatting fixtures, e2e picker test, manual.
- **Sources:** our design; calendar policy belongs to area 13, this entry is its shell surface.
- **Baseline:** `[ ]` no calendar choice exists.
- **Arabic and RTL:** the rule against inferring religious practice from language or location is applied here: the calendar choice is explicit only.

### ARS-009 Long Arabic strings in constrained controls

- **Parent / sub-features:** ARS-001.
- **What it does:** Arabic labels that are longer than their Latin counterparts do not break layouts: buttons grow, tabs shorten by rule, and no label is truncated mid-word without a way to read it.
- **Rules and edge cases:**
  1. A button grows to fit up to 2 lines, then the label is shortened by an approved short form from the catalog.
  2. A tab label is one word; a longer name goes to the overflow menu.
  3. A truncated label has a title and an accessible full name.
  4. Arabic short forms are reviewed by a native speaker and stored in the catalog as a separate key.
  5. A test renders the 30 longest Arabic labels in the tightest component and fails on overflow.
- **Data:** catalog keys with a `_short` variant.
- **API and events:** none.
- **UI:** component gallery page with the longest labels.
- **Repo placement:** `apps/web/src/ui/Button.tsx` (new), catalog `apps/web/src/i18n/ar.json` (new or existing, verify), tests `apps/web/tests/long-arabic-labels.test.ts` (new).
- **Dependencies:** I18N-001, A11-009.
- **Acceptance:**
  - [ ] No label overflows its component in the gallery test.
  - [ ] Every truncated label has a full accessible name.
  - [ ] Short forms exist for the 30 longest labels.
  - [ ] Tabs hold one word.
- **Test plan:** visual overflow test, manual review of the short forms.
- **Sources:** our design; catalog structure belongs to area 13.
- **Baseline:** `[ ]` no Arabic catalog exists.
- **Arabic and RTL:** this entry is the Arabic label length rule.

### ARS-010 Keyboard and input on Arabic layouts

- **Parent / sub-features:** ARS-002, A11-029.
- **What it does:** Shortcuts work on an Arabic keyboard layout, where the letter keys produce Arabic characters, and no shortcut depends on a Latin-only key position.
- **Rules and edge cases:**
  1. Shortcuts are matched on the physical key where the platform reports a code, not on the produced character.
  2. A shortcut that must use a character key falls back to the physical position and says so in the sheet.
  3. Arabic letter shortcuts are not used for commands that operate in a text field.
  4. The shortcut sheet shows the key as it appears on the current layout.
  5. A test simulates an Arabic layout and runs the 10 most used shortcuts.
- **Data:** none.
- **API and events:** none.
- **UI:** shortcut sheet with a layout note.
- **Repo placement:** `packages/core/src/commands/registry.ts` (new), tests `apps/web/tests/arabic-layout-shortcuts.test.ts` (new).
- **Dependencies:** A11-029.
- **Acceptance:**
  - [ ] The 10 shortcuts pass under a simulated Arabic layout.
  - [ ] No command depends on a produced Latin character.
  - [ ] The sheet shows the current layout key.
  - [ ] Letter shortcuts are inert in text fields.
- **Test plan:** e2e with a layout override, manual on a machine with an Arabic layout.
- **Sources:** our design.
- **Baseline:** `[ ]` no shortcut system exists.
- **Arabic and RTL:** this entry is the Arabic keyboard rule for shortcuts.
