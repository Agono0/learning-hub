# 13.215 Find-in-page match navigation display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TQX-001, TQX-002, TQX-003, TQX-004, TQX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TQX block: the find-in-page bar on reading surfaces, its match count, navigation and highlight display. Global search lives in the SRH block; this file covers finding within one open document. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TQX-001 Find bar invocation and layout

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Find in page.
- **What it does:** reading surfaces offer find-in-page from the surface menu and a documented shortcut; the bar docks without covering content.
- **Rules and edge cases:**
  1. The bar opens from the surface menu and the documented key, tested.
  2. The bar docks at the top on phones and the toolbar area on tablets, per the layout rules (LYT), tested.
  3. Opening pre-fills the current text selection where one exists, tested.
  4. Content shifts for the bar; nothing hides behind it, tested.
  5. The bar closes with escape or its close control and clears its state, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Find bar.
- **Repo placement:** Reading surfaces.
- **Dependencies:** KBD-001, LYT-001.
- **Acceptance:**
  - [ ] Invocation paths (UI test).
  - [ ] Layout behavior (UI tests).
- **Test plan:** UI.
- **Sources:** Platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar layout mirrors in RTL; input handles Arabic.

### TQX-002 Match counting and position display

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Find in page.
- **What it does:** the bar shows the match count and the current match position (for example: 3 of 12), updating live as the query edits.
- **Rules and edge cases:**
  1. Counts update live while typing with a documented debounce, tested.
  2. The position label uses the locale's numerals and ordering (FRM rules), tested.
  3. Zero matches show a clear no-results state, never a stale count, tested.
  4. Very long documents cap live counting with a documented behavior, stated in help.
  5. The count never includes hidden or collapsed content the reader cannot reach, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Count label.
- **Repo placement:** Find bar.
- **Dependencies:** FRM-001, TQX-001.
- **Acceptance:**
  - [ ] Live counting (UI tests).
  - [ ] Zero state (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Count label localizes; numerals follow locale choice.

### TQX-003 Match navigation

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Find in page.
- **What it does:** next and previous controls move between matches, scrolling them into view with a consistent margin; wrap-around announces itself.
- **Rules and edge cases:**
  1. Next and previous move through matches in reading order, RTL-aware, tested.
  2. The current match scrolls into view with a documented top margin, tested.
  3. Wrapping past the last match announces wrap-around visually and to assistive tech, tested.
  4. Keyboard users navigate with the documented keys (KBD rules), tested.
  5. Navigation works in collapsed sections by expanding them as needed, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Match navigation.
- **Repo placement:** Reading surfaces.
- **Dependencies:** KBD-001, RTL-001, TQX-001.
- **Acceptance:**
  - [ ] Order (UI tests).
  - [ ] Wrap announcement (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Platform conventions; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Navigation order correct in RTL documents.

### TQX-004 Match highlight display

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Find in page.
- **What it does:** matches highlight in the document with the current match distinct; highlights clear when the bar closes.
- **Rules and edge cases:**
  1. All matches highlight; the current match uses a stronger treatment, from theme tokens (THM rules), tested.
  2. Highlight colors meet contrast minimums against text (ACC rules), tested.
  3. Highlights never alter the document; they are a view layer, enforced.
  4. Closing the bar clears all highlights, tested.
  5. Highlights render over mixed-direction text correctly, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Highlights.
- **Repo placement:** Reading surfaces.
- **Dependencies:** ACC-001, THM-001, TQX-001.
- **Acceptance:**
  - [ ] Highlight rendering (UI tests).
  - [ ] View-only (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlighting correct over Arabic shaping and ligatures.

### TQX-005 Find in special content

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Find in page.
- **What it does:** find covers text content; images, handwriting and audio note their limits honestly instead of pretending to search.
- **Rules and edge cases:**
  1. Text in documents, notes and transcripts is searchable; the docs list the covered types.
  2. Images and handwriting do not match; where the platform offers text recognition, results mark as approximate, documented.
  3. Audio surfaces search their transcript where one exists (AUR rules), tested.
  4. Content excluded from matching says so in the no-results state when relevant, tested.
  5. Locked content searches only after unlock (LCK rules), enforced.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Find bar.
- **Repo placement:** Reading surfaces; media surfaces.
- **Dependencies:** AUR-001, LCK-001, TQX-001.
- **Acceptance:**
  - [ ] Coverage (unit tests).
  - [ ] Locked behavior (unit test).
- **Test plan:** Unit.
- **Sources:** Platform text-recognition knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No-results text localizes.
