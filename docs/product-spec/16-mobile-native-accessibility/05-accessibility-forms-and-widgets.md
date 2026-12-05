# 16.5 Accessible forms, composite widgets and learning surfaces

**Status:** reachable - `apps/web/app/review/page.tsx` exists and the import graph reaches it; `packages/core/tests/commands-registry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The core module `packages/core/src/a11y/wcag.ts` already holds a roving tabindex state machine, live region queuing and a screen-reader flashcard state machine (verified). These entries extend that module rather than inventing a parallel one.

### A11-020 Form field labelling and error association

- **Parent / sub-features:** A11-000. Children A11-021 required fields, A11-022 error summary.
- **What it does:** Every field has a programmatic label, a hint and an error message bound to it, so a screen reader reads the label, the state and the error together when focus lands.
- **Rules and edge cases:**
  1. A visible label is bound with `for` and `id`; a placeholder is never the only label.
  2. The hint is bound with `aria-describedby` and the error text is appended to the same description, in that order.
  3. An invalid field sets `aria-invalid` and keeps focus in place; focus does not jump on each keystroke.
  4. A required field uses `aria-required` and the word "required" in the visible label, not an asterisk alone.
  5. A group of radio buttons uses a fieldset with a legend; the legend is the group question.
  6. Errors are written as a statement of what to do, not only what failed.
- **Data:** none.
- **API and events:** none.
- **UI:** shared `Field` component with label, hint, error and a state preview in the component gallery.
- **Repo placement:** `apps/web/src/ui/Field.tsx` (new), `apps/web/src/ui/FormError.tsx` (new), tests `apps/web/tests/form-a11y.test.ts` (new).
- **Dependencies:** A11-006, A11-021.
- **Acceptance:**
  - [ ] Every field in the gallery has a bound label.
  - [ ] An invalid field is announced with label, state and error in one reading.
  - [ ] Required fields are marked in text and in ARIA.
  - [ ] Radio groups use a fieldset and legend.
- **Test plan:** DOM assertions over the gallery, manual with NVDA and VoiceOver on one long form.
- **Sources:** our design; the existing core a11y module is the anchor for announcements.
- **Baseline:** `[ ]` no shared field component exists.
- **Arabic and RTL:** the label sits above the field in both directions, the error text keeps its own direction, and the required word is translated.

### A11-021 Error summary and focus management on submit

- **Parent / sub-features:** A11-020.
- **What it does:** Submitting a form with errors moves focus to an error summary that lists each error as a link to its field, and the summary is announced once.
- **Rules and edge cases:**
  1. The summary appears above the form and receives focus; it is not a dialog.
  2. Each entry is a link that moves focus to the field and keeps the summary reachable with the back button.
  3. The summary text starts with the error count.
  4. A successful submit announces the result and moves focus to the result heading.
  5. A network failure on submit keeps the entered values and shows a retry that does not duplicate the submit.
- **Data:** none.
- **API and events:** none.
- **UI:** `ErrorSummary` component used by every form with more than one field.
- **Repo placement:** `apps/web/src/ui/ErrorSummary.tsx` (new), tests `apps/web/tests/error-summary.test.ts` (new).
- **Dependencies:** A11-020, A11-007.
- **Acceptance:**
  - [ ] Focus lands on the summary after a failed submit.
  - [ ] Each summary link focuses its field.
  - [ ] The count is spoken first.
  - [ ] A retry after a network failure does not create a duplicate record.
- **Test plan:** e2e on two forms, manual with a screen reader, handler test for idempotent submit.
- **Sources:** our design.
- **Baseline:** `[ ]` no error summary exists.
- **Arabic and RTL:** the count uses locale numerals and the list order follows reading direction.

### A11-022 Composite widget keyboard contract

- **Parent / sub-features:** A11-000. Children A11-023 grid, A11-024 tree, A11-025 tabs.
- **What it does:** Every composite widget (grid, tree, tab list, menu, toolbar, listbox) implements one keyboard contract, built on the roving tabindex machine in core, so a user learns one pattern and it works everywhere.
- **Rules and edge cases:**
  1. Tab enters the widget once and lands on the active item; arrow keys move inside; Tab leaves the widget.
  2. Home and End move to the first and last item; Page Up and Page Down move by a screenful in grids.
  3. Type-ahead moves to the next item starting with the typed characters, within 500 ms of the last key.
  4. Selection with Space or Enter follows the widget type: single, multiple with Ctrl, range with Shift in grids.
  5. A disabled item is skipped by arrows and still announced by type-ahead as disabled.
  6. Escape exits an editing cell or closes a popup without losing the widget position.
- **Data:** none.
- **API and events:** reuse of the existing roving tabindex state machine in `packages/core/src/a11y/wcag.ts`.
- **UI:** a gallery page showing each widget with a keyboard help line.
- **Repo placement:** `packages/core/src/a11y/roving.ts` (new, wrapper over existing), `apps/web/src/ui/Grid.tsx` (new), `apps/web/src/ui/Tree.tsx` (new), tests `packages/core/tests/roving-contract.test.ts` (new).
- **Dependencies:** A11-006.
- **Acceptance:**
  - [x] A roving tabindex state machine exists in core.
  - [ ] All five widget types pass the shared contract test.
  - [ ] Type-ahead works with Arabic and Latin characters.
  - [ ] Escape does not move the widget position.
- **Test plan:** contract test parameterized over the five widgets, manual keyboard run, screen reader spot check.
- **Sources:** our design, on the existing core module.
- **Baseline:** `[~]` core machine exists, widgets do not use it yet.
- **Arabic and RTL:** arrow left and right map to reading direction in a grid, so right moves forward in RTL; type-ahead compares Arabic letters with and without diacritics.

### A11-023 Database table as an accessible grid

- **Parent / sub-features:** A11-022, area 03.
- **What it does:** A database table view is a real grid for assistive technology: rows and columns are announced with their headers, cells are editable by keyboard, and the current cell is always known.
- **Rules and edge cases:**
  1. The grid announces row number and column name on focus, for example "row 4 of 120, Due date".
  2. Header cells are sticky visually and programmatically, so the column name is read in every row.
  3. Editing a cell is Enter or typing; Escape cancels; Tab commits and moves right.
  4. A column with a computed value is announced as read only.
  5. A filter that hides rows announces the new count and keeps focus on a valid row.
  6. Sorting announces the new sort order once.
- **Data:** none; the view is data from area 03.
- **API and events:** none.
- **UI:** table view with a keyboard help row and a cell editor.
- **Repo placement:** `apps/web/src/components/DatabaseGrid.tsx` (new), tests `apps/web/tests/database-grid-a11y.test.ts` (new).
- **Dependencies:** A11-022, area 03 views.
- **Acceptance:**
  - [ ] Row and column context is announced on focus.
  - [ ] Editing and committing work from the keyboard alone.
  - [ ] Computed columns announce read only.
  - [ ] A filter change announces the count.
- **Test plan:** e2e keyboard script over a 120 row fixture, manual with NVDA, visual check of sticky headers.
- **Sources:** our design; the grid is a new surface, no vendor behavior adopted.
- **Baseline:** `[ ]` no grid component exists.
- **Arabic and RTL:** column order mirrors in RTL and the announcement uses the visual column position.

### A11-024 Review screen as a screen reader flow

- **Parent / sub-features:** A11-000, area 10 review.
- **What it does:** Reviewing cards works without sight: the question is read, the answer is revealed on request, the grade buttons are reachable and their meaning is spoken, and the next card is announced.
- **Rules and edge cases:**
  1. Focus lands on the question heading when a card appears, and the card counter is announced with it.
  2. Space or Enter reveals the answer; the answer is announced once, not twice.
  3. Grades are a radio group with number keys 1 to 4 and the interval each grade would produce.
  4. The screen never auto-advances while a screen reader is active; auto-advance is off in that mode.
  5. A card with an image has a description; a card without one states "image without description" rather than reading a file name.
  6. A card with math announces the formula in a readable form and offers the raw expression.
- **Data:** none beyond the card record.
- **API and events:** the existing screen-reader flashcard state machine in `packages/core/src/a11y/wcag.ts` (verified).
- **UI:** review screen with a hidden but focusable control strip and a visible keyboard help.
- **Repo placement:** `apps/web/app/review/page.tsx` (existing), `apps/web/src/ui/AccessibleFlashcard.tsx` (existing, verify), tests `apps/web/tests/review-a11y.test.ts` (new).
- **Dependencies:** A11-022, area 10.
- **Acceptance:**
  - [x] A screen-reader flashcard state machine exists in core.
  - [ ] The answer is announced once on reveal.
  - [ ] Grades work with number keys and announce the interval.
  - [ ] Auto-advance is off when a screen reader is detected.
- **Test plan:** manual with NVDA and VoiceOver on a 10 card session, unit on the state machine transitions.
- **Sources:** our design; existing core and `AccessibleFlashcard.tsx` are verified code.
- **Baseline:** `[~]` state machine and component exist; the full flow is unverified.
- **Arabic and RTL:** Arabic cards are read with the Arabic voice, the grade labels are translated, and numbers follow the locale.

### A11-025 Drag and drop alternative for every drag action

- **Parent / sub-features:** A11-000.
- **What it does:** Every action that can be done by dragging has a keyboard and menu equivalent: move a block, reorder a list, move a card to a deck, resize a column.
- **Rules and edge cases:**
  1. A block move has "Move up", "Move down", "Move to page" in the block menu with shortcuts.
  2. Reordering announces the new position, for example "moved to position 3 of 12".
  3. Column resize has a keyboard handle with left and right arrows and a stated width.
  4. Dragging a file into the editor has an "Insert file" menu entry with the same result.
  5. A drag that is cancelled leaves the item in its original position with no partial write.
- **Data:** none.
- **API and events:** none.
- **UI:** block menu entries, a resize handle with a focus state and arrow key support.
- **Repo placement:** `apps/web/src/components/BlockMenu.tsx` (existing, verify), `apps/web/src/ui/ResizeHandle.tsx` (new), tests `apps/web/tests/drag-alternatives.test.ts` (new).
- **Dependencies:** A11-022, DSK-005.
- **Acceptance:**
  - [ ] Every drag action in the gallery has a menu equivalent.
  - [ ] Reorder announces the new position.
  - [ ] Column width changes from the keyboard.
  - [ ] A cancelled drag writes nothing.
- **Test plan:** inventory test that fails when a drag handler has no equivalent, manual keyboard run.
- **Sources:** our design.
- **Baseline:** `[ ]` no inventory or alternatives exist.
- **Arabic and RTL:** "Move left" and "Move right" are named by reading direction, so the labels swap in RTL.

### A11-026 Reduced data mode for slow connections

- **Parent / sub-features:** A11-001, PRF-006.
- **What it does:** A reduced data mode turns off autoplay, skips decorative images, lowers image quality and defers non-essential sync, and the user can see what was saved.
- **Rules and edge cases:**
  1. The mode is on by default when the connection reports a slow type or data saver, and the user can override.
  2. Video never autoplays in this mode; a poster image with a play control is shown.
  3. Decorative images are not downloaded; images with a description are downloaded at reduced size.
  4. Sync runs only on a manual action or on unmetered networks.
  5. Settings show data saved in the last 7 days where the platform reports bytes.
- **Data:** `accessibility.reducedData` boolean and the last 7 day byte count.
- **API and events:** reads the network information API where available; event `network.changed`.
- **UI:** switch in settings, poster state for video, a data saved line.
- **Repo placement:** `apps/web/src/lib/network.ts` (new), `apps/web/src/ui/MediaPoster.tsx` (new), tests `apps/web/tests/reduced-data.test.ts` (new).
- **Dependencies:** PRF-006, area 12.
- **Acceptance:**
  - [ ] No video autoplays in reduced data mode.
  - [ ] Decorative images are not requested.
  - [ ] Sync waits for an unmetered network or a manual action.
  - [ ] The saved bytes line appears when the platform reports bytes.
- **Test plan:** network emulation test, request log assertion, manual on a metered phone.
- **Sources:** our design; network information API support per browser is `[unverified]`.
- **Baseline:** `[ ]` no reduced data mode exists.
- **Arabic and RTL:** no direction-specific behavior.

### A11-027 Focus visible styling across themes and surfaces

- **Parent / sub-features:** A11-000, A11-004.
- **What it does:** A focus indicator is visible on every interactive element in every theme, in both directions, and inside the canvas, the ink toolbar and the media player.
- **Rules and edge cases:**
  1. The ring is at least 2 px, offset by 2 px, and meets 3:1 against both the element and the page.
  2. Focus visible uses `:focus-visible` so a mouse click does not draw a ring, but a keyboard press always does.
  3. Custom canvas elements draw their own ring inside the canvas bounds.
  4. The ring never clips at the edge of a scroll container.
  5. A ring on a dark image is drawn with a two-tone outline so it stays visible.
- **Data:** none.
- **API and events:** none.
- **UI:** global focus style plus a canvas focus helper.
- **Repo placement:** `apps/web/app/globals.css` (existing), `apps/web/src/lib/canvas-focus.ts` (new), tests `apps/web/tests/focus-visible.test.ts` (new).
- **Dependencies:** A11-004.
- **Acceptance:**
  - [ ] Every interactive element in the gallery shows a ring on keyboard focus.
  - [ ] The ring meets 3:1 in all themes.
  - [ ] A canvas control draws its own ring.
  - [ ] No ring is clipped in a scroll container.
- **Test plan:** visual test per theme, contrast assertion, manual keyboard run.
- **Sources:** our design; `checkWcagContrast` in core is reused for the assertion.
- **Baseline:** `[ ]` no focus visible policy exists.
- **Arabic and RTL:** the ring offset mirrors with the element and the style itself is direction independent.

### A11-028 Screen reader text for icons, counts and state

- **Parent / sub-features:** A11-000.
- **What it does:** An icon button has a name, a badge count is spoken as a sentence, and a state icon (sync, offline, exam lock) is described in words rather than as an icon font glyph.
- **Rules and edge cases:**
  1. An icon-only button has an accessible name and a tooltip that matches it.
  2. A badge reads "3 new items", not "3".
  3. A decorative icon is hidden from the accessibility tree.
  4. A state icon has a text label visible on hover and in the accessibility tree.
  5. A count above 99 reads "more than 99".
  6. Icon names come from the catalog and change with the language.
- **Data:** none.
- **API and events:** none.
- **UI:** `IconButton` with a required `label` prop, `Badge` with a `label` template.
- **Repo placement:** `apps/web/src/ui/IconButton.tsx` (new), `apps/web/src/ui/Badge.tsx` (new), tests `apps/web/tests/icon-names.test.ts` (new).
- **Dependencies:** A11-008, I18N-001.
- **Acceptance:**
  - [ ] `IconButton` refuses to compile without a label.
  - [ ] Badges read as sentences.
  - [ ] Decorative icons are hidden.
  - [ ] Counts above 99 read as a range.
- **Test plan:** type test for the required prop, DOM assertion on names, manual with a screen reader.
- **Sources:** our design.
- **Baseline:** `[ ]` no labelled icon component exists.
- **Arabic and RTL:** labels are translated and the plural form follows the locale plural rules from 13.

### A11-029 Keyboard shortcut discovery and remapping

- **Parent / sub-features:** A11-000, DSK-002.
- **What it does:** A shortcut sheet lists every command with its keys, is searchable, and lets the user remap a key. A conflict is reported before saving.
- **Rules and edge cases:**
  1. The sheet opens with `?` and from Help, and is a dialog with focus trapped inside.
  2. Search filters by command name in the current language and by the key sequence.
  3. Remapping rejects a sequence already used, unless the user confirms the replacement and sees what it takes from.
  4. A remapped shortcut syncs across devices for the account and is stored per platform.
  5. Single letter shortcuts are disabled while a text field has focus.
  6. Reset per command and reset all are both available.
- **Data:** `shortcut_bindings(user_id, command_id, platform, sequence)` in migration `040` (placeholder).
- **API and events:** `GET/PUT /api/settings/shortcuts`.
- **UI:** shortcut dialog with a search field, a table and an inline recorder.
- **Repo placement:** `packages/core/src/commands/registry.ts` (new), `apps/web/src/ui/ShortcutSheet.tsx` (new), handler `apps/web/src/server/handlers/settings/shortcuts/route.ts` (new).
- **Dependencies:** DSK-002.
- **Acceptance:**
  - [ ] Every registered command appears in the sheet.
  - [ ] Search matches a localized name.
  - [ ] A conflict is shown before saving.
  - [ ] Single letter shortcuts are inert in a text field.
- **Test plan:** unit over the registry, e2e remap flow, manual with an Arabic locale.
- **Sources:** our design.
- **Baseline:** `[ ]` no command registry or shortcut sheet exists.
- **Arabic and RTL:** the key column stays LTR inside the RTL table, and the command names are translated.
