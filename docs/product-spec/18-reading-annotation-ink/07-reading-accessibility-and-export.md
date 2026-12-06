# 18.7 Reading accessibility and export

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/reading/page.tsx` exists and the import graph reaches it; `packages/core/tests/eink-mode.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The accessibility primitives in `packages/core/src/a11y/wcag.ts` (contrast, target size, roving tabindex, live regions, screen-reader flashcard state machine) are reused here. Research: `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only) and `../research/gap7-platform-accessibility-performance.md` section 2 (official help pages, nothing tested).

### RAX-001 Keyboard navigation inside a document

- **Parent / sub-features:** RAX-000. Children RAX-002 focus, RAX-003 reading order.
- **What it does:** Keyboard navigation inside a document. Read from the repo: the reading page has almost no keyboard support today (a search for key handlers found one: Enter in the guiding question box; the only labels found are on the dismiss and delete icon buttons), and the fragment text is drawn by the markdown component with no tab stop. A shortcut system already exists for the task list, and its keys overlap with the ones proposed here, so the reader needs its own surface in that system, not a separate key handler.
- **Rules and edge cases:**
  1. Verified: the shortcut map has a binding type with an id, a default combo, a label and a `surface` of `task-list` or `global`; the seven defaults are `j` and `k` (task cursor down and up), `x` (select), `enter` (open), `shift+enter` (complete), `?` (cheat sheet) and `escape` (cancel); overrides are stored per device and conflicts are flagged in the settings section.
  2. Verified: the combo grammar is one final key with ordered modifiers; a sequence such as 'G then a number' cannot be written, and the final key pattern accepts letters, digits and symbols including the square brackets, so `[` and `]` for headings are valid combos.
  3. Verified: `j`, `k` and `?` are already bound on the task list surface; binding the same letters on a `reader` surface is fine as long as the page gates on the surface (the same rule the task page uses), and the conflict check must compare only bindings of the same surface or global.
  4. Verified (by search): no reader key handler, no focusable reader surface, no live region for the current heading and no keyboard help sheet were found in the reading page; the cheat sheet `?` is global, so it can list reader keys when the surface is active.
  5. Rule: add the surface `reader` and these defaults: `j` and `k` line down and up (48 pixels per line, proposal), `space` and `shift+space` one screen minus 40 pixels of overlap, `[` and `]` previous and next heading, `n` and `p` next and previous annotation, `g` opens a small 'go to' box (a page or heading number) instead of a two key sequence, `home` and `end` for the start and end of the fragment.
  6. Rule: the reader surface is a focusable region with a name (`tabindex 0`, a label such as 'Reading: title') and a visible focus ring; keys act only while it has focus, never while a text field, the guiding question box or a selection menu has focus, and never when a modifier other than the listed ones is held (so copy, select all and find keep working).
  7. Rule: moving to a heading or annotation updates a polite live region with its text (a heading's text, an annotation's first 80 characters of quote) and puts a visible mark on it; the reading position (percent) updates after the scroll settles.
  8. Rule: all reader bindings are listed in the cheat sheet under 'Reader' and can be overridden in the shortcuts settings, with the conflict check per surface.
  9. Rule: the 'go to' box accepts a number and Enter, Escape closes it, and a number out of range says 'Pages 1 to N' and does not move.
- **Data:** No stored field except per device overrides in the existing shortcut overrides store (device local). The surface value `reader` is added to the binding type.
- **API and events:** No route. Core change: `surface: 'task-list' | 'global' | 'reader'` and seven new default bindings in the shortcut map.
- **UI:** A focusable reader region with a visible ring, a live region for announcements, a 'Reader' group in the cheat sheet, and a small go to box.
- **Repo placement:** `apps/web/src/lib/reader-keys.ts` (new), tests `apps/web/tests/reader-keyboard.test.ts` (new).
- **Dependencies:** RDG-002, A11-022.
- **Acceptance:**
  - [ ] With the reader focused, `j` scrolls one line and `space` one screen minus the overlap.
  - [ ] `]` moves to the next heading and the live region says its text.
  - [ ] `n` moves to the next annotation and the live region gives the quote start.
  - [ ] Typing `j` in the guiding question box types the letter and does not scroll.
  - [ ] Ctrl+C with a selection copies as before.
  - [ ] The cheat sheet lists the reader keys only on the reader surface.
  - [ ] Overriding `j` on the reader does not change the task list.
- **Test plan:** Tests (core and web): `reader_surface_added_with_defaults`, `final_key_pattern_accepts_square_brackets`, `conflict_check_per_surface`, `task_list_j_unchanged`, `reader_j_scrolls_one_line`, `space_scrolls_screen_minus_40`, `next_heading_announces_text`, `next_annotation_announces_quote_80_chars`, `keys_ignored_in_text_field`, `ctrl_c_not_intercepted`, `go_to_out_of_range_message`, `cheat_sheet_lists_reader_keys_on_reader_surface`, `override_on_reader_leaves_task_list`, `no_reader_key_handler_today` (documents, by search), `reader_region_is_focusable_and_named` (fails today).
- **Sources:** `packages/core/src/tasks/shortcuts.ts` (lines 1 to 80 read: the binding type with two surfaces, the seven defaults, the combo grammar and its final key pattern), `apps/web/app/reading/page.tsx` (a search for key handlers, tab stops and labels; the fragment is drawn by the markdown component at lines 749, 950 and 1018) and `apps/web/src/components/settings/ShortcutsSection.tsx` (header read: per device overrides and conflict flags); by reading and search, not run.
- **Baseline:** `[~]` a configurable shortcut map with per surface bindings, conflict detection, per device overrides, a global cheat sheet and a settings section exist (read); the reader surface, reader bindings, a focusable named reader region, live announcements and the go to box are `[ ]`; by search the reading page has one key handler (Enter in the question box).
- **Arabic and RTL:** In right to left documents the same keys apply and scroll direction is vertical, so no key is mirrored; heading and annotation announcements are read in the document's language; the go to box accepts Arabic-Indic digits.

### RAX-002 Focus management across reader panes

- **Parent / sub-features:** RAX-001.
- **What it does:** In a reader with a contents pane, an annotation pane and the text, focus moves between panes predictably and never gets lost after an action.
- **Rules and edge cases:**
  1. Each pane is a landmark with a label.
  2. Opening the contents moves focus into it and closing returns focus to the toolbar button.
  3. Jumping from the contents to a chapter places focus on the chapter heading.
  4. A note editor opens as a dialog with trapped focus and returns focus to its annotation.
  5. A pane that closes because of a resize returns focus to the text.
- **Data:** none.
- **API and events:** none.
- **UI:** three panes with landmarks and a focus order.
- **Repo placement:** `apps/web/src/components/ReaderPanes.tsx` (new), tests `apps/web/tests/reader-focus.test.ts` (new).
- **Dependencies:** RAX-001, A11-006.
- **Acceptance:**
  - [ ] Each pane is a labeled landmark.
  - [ ] Focus returns to the trigger on close.
  - [ ] A jump places focus on the heading.
  - [ ] A resize-driven close returns focus to the text.
- **Test plan:** keyboard e2e, manual with a screen reader, resize test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/LayoutPanel.tsx`, `packages/core/src/reading/panes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no panes exist.
- **Arabic and RTL:** pane order mirrors and landmark labels are translated.

### RAX-003 Reading order for scanned and multi-column pages

- **Parent / sub-features:** RAX-001, PDF-011.
- **What it does:** A scanned or multi-column page has a reading order the user can correct, and the correction applies to screen reader output, text selection and highlight anchors.
- **Rules and edge cases:**
  1. Detected order is shown as numbered blocks the user can drag.
  2. A corrected order is stored per page and used by all three consumers.
  3. A page with one column shows no order editor.
  4. The correction is undoable and versioned per page.
  5. A corrected order is included when the page is exported.
- **Data:** `pdf_reading_order` from PDF-011, extended with a version.
- **API and events:** `PUT /api/documents/:id/pages/:page/order`.
- **UI:** order editor with numbered blocks.
- **Repo placement:** `packages/core/src/pdf/reading-order.ts` (new), tests `packages/core/tests/reading-order.test.ts` (new).
- **Dependencies:** PDF-011, ANN-002.
- **Acceptance:**
  - [ ] The editor appears only for multi-column or scanned pages.
  - [ ] The order affects screen reader output and selection.
  - [ ] Corrections are versioned.
  - [ ] Export includes the order.
- **Test plan:** e2e on a two column fixture, manual with a screen reader, export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/hub/handlers-registry.ts`, `apps/web/src/server/handlers/reader/documents/[id]/pages/[page]/order/route.ts`, `packages/db/src/migrations/412-pdf-reading-order.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no reading order editor exists.
- **Arabic and RTL:** a right-to-left page numbers blocks from the right and the editor mirrors.

### RAX-004 Accessible annotations

- **Parent / sub-features:** RAX-000, ANN-001.
- **What it does:** Highlights and notes are in the accessibility tree as a list with text, and a screen reader user can create, read and delete them without a mouse.
- **Rules and edge cases:**
  1. Each annotation exposes its quote, note and author as text.
  2. Creating a highlight from the keyboard uses the selection and a shortcut.
  3. A highlight marker in the margin is not focusable; the annotation list is the accessible entry point.
  4. Deleting an annotation announces the result and the undo.
  5. The count of annotations is announced when the list opens.
- **Data:** none.
- **API and events:** none.
- **UI:** annotation list with full text and keyboard actions.
- **Repo placement:** `apps/web/src/components/AnnotationList.tsx` (new), tests `apps/web/tests/annotation-a11y.test.ts` (new).
- **Dependencies:** ANN-001, A11-022.
- **Acceptance:**
  - [ ] Annotations expose quote, note and author.
  - [ ] Keyboard creation works.
  - [ ] Margin markers are not focus stops.
  - [ ] Deletion announces the undo.
- **Test plan:** manual with NVDA and VoiceOver, keyboard e2e.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/annotation-a11y.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no annotation list exists.
- **Arabic and RTL:** the quote is announced in its own language when tagged.

### RAX-005 Read aloud with highlight sync for accessibility

- **Parent / sub-features:** RAX-000, RDG-005.
- **What it does:** Read aloud works as an accessibility feature with sentence highlighting, keyboard control and no dependence on the mouse, and it reads annotations on request.
- **Rules and edge cases:**
  1. Controls are buttons with names, and Space toggles play when the reader has focus.
  2. The spoken sentence is highlighted visually and marked in the accessibility tree.
  3. "Read annotations" reads the notes for the current page.
  4. Speed and voice are reachable from the keyboard.
  5. Speech never reads hidden or collapsed content.
- **Data:** none.
- **API and events:** none.
- **UI:** read aloud controls in the toolbar with a speed control.
- **Repo placement:** `apps/web/src/components/ReaderTts.tsx` (new), tests `apps/web/tests/read-aloud-a11y.test.ts` (new).
- **Dependencies:** RDG-005, A11-003.
- **Acceptance:**
  - [ ] Space toggles play with reader focus.
  - [ ] The spoken sentence is marked.
  - [ ] Annotations can be read on request.
  - [ ] Hidden content is not read.
- **Test plan:** manual on three platforms, keyboard e2e.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/ReadAloudPanel.tsx`, `packages/core/src/reading/speech.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no read aloud exists.
- **Arabic and RTL:** Arabic voice availability is `[unverified]` per platform and stated in the UI when missing.

### RAX-006 High contrast and dark reading modes

- **Parent / sub-features:** RAX-000, A11-004.
- **What it does:** The reader offers light, sepia, dark and high contrast page themes, each meeting contrast floors, with the ink layer staying visible in all of them.
- **Rules and edge cases:**
  1. Text contrast is at least 7:1 in high contrast and 4.5:1 in the others.
  2. Ink colors are adjusted in dark mode only by a luminance shift, never by hue change.
  3. A highlight color keeps text readable in every theme.
  4. Images are not inverted.
  5. The theme applies to the page surface only, not the app chrome.
- **Data:** `reader_prefs.theme` per device.
- **API and events:** none.
- **UI:** theme row with four swatches and a preview paragraph.
- **Repo placement:** `packages/core/src/reading/themes.ts` (new), tests `packages/core/tests/reader-themes.test.ts` (new).
- **Dependencies:** A11-004, INK-002.
- **Acceptance:**
  - [ ] High contrast meets 7:1.
  - [ ] Ink is shifted by luminance only.
  - [ ] Highlights keep text readable in all themes.
  - [ ] Images are never inverted.
- **Test plan:** contrast assertion per theme, visual diff, manual on e-ink.
- **Sources:** our design; `checkWcagContrast` is reused for the assertion.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/themes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no reader themes exist.
- **Arabic and RTL:** Arabic line height and glyph weight are checked in high contrast.

### RAX-007 Export a document with annotations and sources

- **Parent / sub-features:** RAX-000, ANN-009.
- **What it does:** A document exports as markdown with its annotations, or as a PDF with a flattened annotation layer, and both include the citation and the export date.
- **Rules and edge cases:**
  1. Markdown export puts the document text first, then annotations grouped by page or chapter.
  2. PDF export flattens ink and highlights and keeps the original pages.
  3. The export records the source file hash so a later export can be compared.
  4. Detached highlights export with a marker.
  5. An export over 100 MB is refused with the size named.
- **Data:** none.
- **API and events:** `GET /api/documents/:id/export?format=&annotations=`.
- **UI:** export dialog with format and an annotations toggle.
- **Repo placement:** `packages/core/src/reading/export.ts` (new), tests `packages/core/tests/document-export.test.ts` (new).
- **Dependencies:** ANN-009, PDF-007.
- **Acceptance:**
  - [ ] Markdown export orders text then annotations.
  - [ ] PDF export flattens the layer.
  - [ ] The source hash is recorded.
  - [ ] A 100 MB export is refused with the size.
- **Test plan:** file comparison tests, manual open of the PDF, size test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/hub/handlers-registry.ts`, `apps/web/src/server/handlers/reader/documents/[id]/export/route.ts`, `packages/core/src/reading/export.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no document export exists.
- **Arabic and RTL:** markdown keeps Arabic unescaped and the PDF export keeps the document direction.

### RAX-008 Reading on an e-ink display

- **Parent / sub-features:** RAX-000, A11-004.
- **What it does:** The reader has an e-ink mode with no animation, no smooth scrolling, pure black on white and no color-only signals.
- **Rules and edge cases:**
  1. E-ink mode disables page transitions and fades.
  2. Highlights become underline patterns rather than color fills.
  3. Images are shown as greyscale with a dithering option.
  4. The mode is manual, not detected.
  5. Progress bars and badges use shapes and text, not color.
- **Data:** `reader_prefs.eink` boolean.
- **API and events:** none.
- **UI:** e-ink switch in reader settings.
- **Repo placement:** `packages/core/src/reading/eink.ts` (new), tests `packages/core/tests/eink-mode.test.ts` (new).
- **Dependencies:** RAX-006, A11-002.
- **Acceptance:**
  - [ ] No transitions run in e-ink mode.
  - [ ] Highlights use patterns.
  - [ ] Color is never the only signal.
  - [ ] The mode is manual.
- **Test plan:** visual test on an e-ink device profile, unit on the theme resolver.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/eink.ts`, `packages/core/src/reading/themes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no e-ink mode exists.
- **Arabic and RTL:** pattern underlines follow the text direction and do not break shaping.

### RAX-009 Screen reader reading of formulas and code

- **Parent / sub-features:** RAX-000, A11-005.
- **What it does:** Formulas and code blocks in a document are readable: a formula announces its readable form and offers the raw expression, and code announces its language and preserves indentation.
- **Rules and edge cases:**
  1. A formula with an accessible label uses it; without one, the raw expression is read character by character on request.
  2. Code blocks announce the language when known.
  3. Indentation is described as "indented by N spaces" only on request, never on every line.
  4. Copying a formula copies the raw expression.
  5. A long code block over 200 lines announces a summary and reads on request.
- **Data:** none.
- **API and events:** none.
- **UI:** formula and code blocks with accessible names.
- **Repo placement:** `apps/web/src/components/MathBlock.tsx` (new), `apps/web/src/components/CodeBlock.tsx` (new), tests `apps/web/tests/formula-code-a11y.test.ts` (new).
- **Dependencies:** A11-005.
- **Acceptance:**
  - [ ] A labeled formula announces its label.
  - [ ] Code announces its language.
  - [ ] Indentation is on request only.
  - [ ] Copy yields the raw expression.
- **Test plan:** manual with NVDA and VoiceOver, unit on the label builder.
- **Sources:** our design; math reading quality per reader version is `[unverified]`.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/announce.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no accessible formula or code block exists.
- **Arabic and RTL:** Arabic comments inside code stay right to left with the code block direction set explicitly.

### RAX-010 Export accessibility report for a course reading list

- **Parent / sub-features:** RAX-000, area 20.
- **What it does:** A teacher or a user can export a reading list with a report of each item's accessibility status: captions, alt text, tagged PDF, language metadata.
- **Rules and edge cases:**
  1. Each item gets one of three states: ready, missing metadata, needs work, with the specific missing field.
  2. The report never claims conformance, only the presence of fields.
  3. The export is a table with item title, kind, state and missing fields.
  4. The report is generated from stored metadata, not by re-reading files.
  5. A reading list with no items exports an empty table with a note.
- **Data:** none beyond item metadata.
- **API and events:** `GET /api/reading/lists/:id/accessibility-report`.
- **UI:** report preview and an export button.
- **Repo placement:** `packages/core/src/reading/a11y-report.ts` (new), tests `packages/core/tests/a11y-report.test.ts` (new).
- **Dependencies:** RAX-006, A11-003.
- **Acceptance:**
  - [ ] Each item gets one state and named missing fields.
  - [ ] The report claims no conformance.
  - [ ] It is generated from stored metadata.
  - [ ] An empty list exports with a note.
- **Test plan:** unit on the state resolver, e2e export, manual review of the wording.
- **Sources:** our design; the wording rule follows the accessibility statement entry A11-010.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/accessibility-report.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no report exists.
- **Arabic and RTL:** the report table mirrors and item titles keep their direction.
