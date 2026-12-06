# 18.37 Arabic and complex script reading

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading/arabic-fonts.ts` exists and the import graph reaches it; `packages/core/tests/arabic-fonts.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover shaping and bidi, RTL selection, diacritics, fonts, mixed language, RTL ink pages and dates. Core RTL work is 16.5.

### VRT-001 Arabic shaping and bidi in the reader

- **Parent / sub-features:** VRT-000 complex scripts. Children VRT-002 to VRT-008.
- **What it does:** Arabic text in reflowable documents shapes correctly with mixed Latin numbers and punctuation.
- **Rules and edge cases:**
  1. Use the platform text engine, not custom shaping.
  2. Paragraph direction comes from the text or the document.
  3. Numbers and Latin words keep their order inside Arabic text.
  4. Punctuation placement follows bidi rules.
  5. Selection extends in logical order.
  6. A fixture of 30 mixed paragraphs is tested visually.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/bidi.ts` (new), tests `packages/core/tests/bidi.test.ts` (new)
- **Dependencies:** RDG-001
- **Acceptance:**
  - [ ] Platform engine.
  - [ ] Direction per paragraph.
  - [ ] Logical selection.
  - [ ] Fixture tested.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/FixedLayoutSpread.tsx`, `apps/web/src/components/reading/ReaderChrome.tsx`, `apps/web/src/server/handlers/reading/book/route.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** this entry is Arabic specific in substance.

### VRT-002 Selection handles in RTL

- **Parent / sub-features:** VRT-001.
- **What it does:** Selection handles and highlight ends are correct on bidirectional lines.
- **Rules and edge cases:**
  1. Handles follow logical ends.
  2. Highlight shapes split at direction changes.
  3. Copy returns logical text.
  4. Anchors use logical offsets.
  5. Tested at line wraps.
  6. Fixture with nested direction runs.
- **Data:** anchors.
- **API and events:** none.
- **UI:** selection handles.
- **Repo placement:** `packages/core/src/reading/rtl-selection.ts` (new), tests `packages/core/tests/rtl-selection.test.ts` (new)
- **Dependencies:** VRT-001, ANN-001
- **Acceptance:**
  - [ ] Logical ends.
  - [ ] Split shapes.
  - [ ] Logical copy.
  - [ ] Wrap tests.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/components/reading/ReaderSelectionBar.tsx`, `packages/core/src/reading/rtl-selection.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** anchors store logical offsets, not visual positions.

### VRT-003 Diacritics and tatweel handling

- **Parent / sub-features:** VRT-001.
- **What it does:** Search, highlight and copy treat diacritics and tatweel correctly.
- **Rules and edge cases:**
  1. Search folds diacritics and tatweel.
  2. Display keeps them.
  3. Copy keeps original text.
  4. Highlights span combined marks.
  5. Font fallback keeps marks attached.
  6. A fixture with vocalized text.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/diacritics.ts` (new), tests `packages/core/tests/diacritics.test.ts` (new)
- **Dependencies:** CHR-005
- **Acceptance:**
  - [ ] Fold search.
  - [ ] Display keeps.
  - [ ] Copy original.
  - [ ] Marks attached.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/diacritics.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** fold rule shared with 17.19 search.

### VRT-004 Fonts for Arabic reading

- **Parent / sub-features:** VRT-001.
- **What it does:** The reader offers fonts that suit Arabic, with sizes and line spacing set separately.
- **Rules and edge cases:**
  1. System Arabic fonts plus open licensed ones (choice and licence open, unverified).
  2. Size scale separate from Latin.
  3. Line spacing default 1.7 (proposal).
  4. Preview text in settings.
  5. No Latin only font applied to Arabic.
  6. Fonts download on demand under size caps.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a font picker.
- **Repo placement:** `packages/core/src/reading/arabic-fonts.ts` (new), tests `packages/core/tests/arabic-fonts.test.ts` (new)
- **Dependencies:** CIT-006
- **Acceptance:**
  - [ ] Arabic fonts.
  - [ ] Separate sizes.
  - [ ] Preview.
  - [ ] Download caps.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/arabic-fonts.ts`, `packages/core/src/reading/reader-typography.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic specific.

### VRT-005 Mixed language documents

- **Parent / sub-features:** VRT-001.
- **What it does:** Documents with several languages get per span language tags for voice and search.
- **Rules and edge cases:**
  1. Detection per paragraph.
  2. Manual override.
  3. TTS switches voice if installed.
  4. Search language fold per span.
  5. Hyphenation per language.
  6. Unknown language shows none, not a guess.
- **Data:** span tags.
- **API and events:** none.
- **UI:** a language override.
- **Repo placement:** `packages/core/src/reading/mixed-lang.ts` (new), tests `packages/core/tests/mixed-lang.test.ts` (new)
- **Dependencies:** TXD-005, CIT-005
- **Acceptance:**
  - [ ] Per paragraph.
  - [ ] Override.
  - [ ] TTS switch.
  - [ ] Unknown honest.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/mixed-lang.ts`, `packages/core/src/reading/reader-line.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** mixed Arabic and English tested.

### VRT-006 Ink on RTL pages

- **Parent / sub-features:** VRT-001.
- **What it does:** RTL notebooks mirror page binding, margins and default page order.
- **Rules and edge cases:**
  1. Binding side right.
  2. Cornell margins mirror.
  3. Page order right to left.
  4. Ink strokes unchanged.
  5. Export keeps direction.
  6. Toolbar stays by interface language.
- **Data:** page direction.
- **API and events:** none.
- **UI:** a direction setting.
- **Repo placement:** `packages/core/src/reading/ink-rtl.ts` (new), tests `packages/core/tests/ink-rtl.test.ts` (new)
- **Dependencies:** TRK-006, PGE-004
- **Acceptance:**
  - [ ] Binding right.
  - [ ] Margins mirror.
  - [ ] Ink unchanged.
  - [ ] Export direction.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/ui/PdfReader.tsx`, `packages/core/src/reading/ink-rtl.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic specific.

### VRT-007 Hijri and Gregorian dates in notes

- **Parent / sub-features:** VRT-001.
- **What it does:** Notes show dates in the chosen calendar and keep one stored instant.
- **Rules and edge cases:**
  1. Stored as instants.
  2. Display calendar per STL-007.
  3. Hijri conversion needs a verified library (open).
  4. Day names in the chosen language.
  5. Mixed display option shows both.
  6. Tests on boundary days.
- **Data:** none.
- **API and events:** none.
- **UI:** a calendar choice.
- **Repo placement:** `packages/core/src/reading/hijri.ts` (new), tests `packages/core/tests/hijri.test.ts` (new)
- **Dependencies:** STL-007, TZN-001
- **Acceptance:**
  - [ ] Instants stored.
  - [ ] Display choice.
  - [ ] Boundary tests.
  - [ ] Open library noted.
- **Test plan:** unit.
- **Sources:** library choice undecided (unverified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/HighlightList.tsx`, `packages/core/src/reading/hijri.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Hijri display optional.

### VRT-008 Complex script test record

- **Parent / sub-features:** VRT-001.
- **What it does:** A record of scripts and fixtures tested with state.
- **Rules and edge cases:**
  1. Scripts: Arabic, Hebrew, Persian, Urdu (proposal).
  2. Fixtures named.
  3. Default untested.
  4. Dated.
  5. Only real runs.
  6. Findings linked.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/script-record.ts` (new), tests `packages/core/tests/script-record.test.ts` (new)
- **Dependencies:** AXR-003
- **Acceptance:**
  - [ ] Scripts.
  - [ ] Fixtures.
  - [ ] Default untested.
  - [ ] Dated.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
