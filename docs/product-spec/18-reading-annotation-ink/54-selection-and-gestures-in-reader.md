# 18.54 Text selection in the reader

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover selecting text with touch, pen, mouse and keyboard. Core reading is 18.4.

### SLC-001 Selection by touch handles

- **Parent / sub-features:** SLC-000 selection. Children SLC-002 to SLC-008.
- **What it does:** Long press selects a word and handles extend it with a magnifier.
- **Rules and edge cases:**
  1. Handles large enough.
  2. Magnifier loupe.
  3. Word and sentence expand.
  4. Does not fight page turn.
  5. Haptic tick.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/touch.ts` (new), tests `packages/core/tests/touch.test.ts` (new)
- **Dependencies:** PTN-002
- **Acceptance:**
  - [ ] Handles extend.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-002 Selection by keyboard

- **Parent / sub-features:** SLC-001.
- **What it does:** Shift with arrows extends selection and a shortcut opens actions.
- **Rules and edge cases:**
  1. Shift arrows.
  2. Ctrl shift arrows by word.
  3. Select paragraph shortcut.
  4. Actions key.
  5. Screen reader reads selection.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/keyboard.ts` (new), tests `packages/core/tests/keyboard.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Selection announced.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-003 Selection across pages and columns

- **Parent / sub-features:** SLC-001.
- **What it does:** Selections can cross pages and respect column order.
- **Rules and edge cases:**
  1. Reading order logic.
  2. PDF text order fallback.
  3. Warn when order uncertain.
  4. Copy order same.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/across.ts` (new), tests `packages/core/tests/across.test.ts` (new)
- **Dependencies:** SLC-001
- **Acceptance:**
  - [ ] Two columns correct.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-004 Selection in scanned text

- **Parent / sub-features:** SLC-001.
- **What it does:** Selecting OCR text works with region fallback.
- **Rules and edge cases:**
  1. OCR layer text.
  2. Region select if none.
  3. Confidence label.
  4. Copy as text.
  5. Arabic OCR note unverified.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/ocr.ts` (new), tests `packages/core/tests/ocr.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Region fallback works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-005 Selection with pen

- **Parent / sub-features:** SLC-001.
- **What it does:** Pen can select by tap and drag or by lasso in ink mode.
- **Rules and edge cases:**
  1. Mode clear.
  2. Lasso for ink.
  3. Text select for typed.
  4. Switch by tool.
  5. No accidental selects.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/pen.ts` (new), tests `packages/core/tests/pen.test.ts` (new)
- **Dependencies:** INK-001
- **Acceptance:**
  - [ ] Mode switches.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-006 Selection actions

- **Parent / sub-features:** SLC-001.
- **What it does:** Actions: copy, highlight, note, quote, look up, read aloud.
- **Rules and edge cases:**
  1. Order stable.
  2. Custom list.
  3. Disabled when invalid.
  4. Shortcuts.
  5. Screen reader.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/actions.ts` (new), tests `packages/core/tests/actions.test.ts` (new)
- **Dependencies:** PEN-001
- **Acceptance:**
  - [ ] Order stable.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-007 Selection limits

- **Parent / sub-features:** SLC-001.
- **What it does:** Very large selections are capped for actions with a message.
- **Rules and edge cases:**
  1. Cap 20,000 characters (proposal).
  2. Message.
  3. Copy allowed up to limit.
  4. Quote cap.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** SLC-001
- **Acceptance:**
  - [ ] Cap message shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-008 Selection tests

- **Parent / sub-features:** SLC-001.
- **What it does:** Tests for selection in the reader, written against the one real selection path: the reading page reads the browser selection on mouse up and uses it for highlights and AI helpers.
- **Rules and edge cases:**
  1. Verified in `apps/web/app/reading/page.tsx`: the fragment text is rendered through `Markdown` inside a scrollable box (`max-h-[48vh]`) whose only selection handler is `onMouseUp`, which stores `window.getSelection()?.toString() ?? ''` in the state `selected`; there is no handler for `keyup`, `touchend` or `selectionchange`.
  2. Gap, verified by reading: selecting with the keyboard (Shift plus arrow keys) or with touch handles does not run `onMouseUp`, so `selected` stays empty (or stale) and the button says 'Extract highlights (auto)' instead of '(from selection)'; fix: listen to `selectionchange` on the document, filter to selections inside the fragment box, and debounce 150 ms (proposal).
  3. Verified: with a selection, `extractHighlights` posts `text: selected`; without one it posts none and the server picks candidates automatically; after a successful extraction `setSelected('')` clears it (line about 406).
  4. Verified: the AI helpers use `selected` or, when empty, the first 2000 characters of the fragment (`detail?.fragment.text.slice(0, 2000)`); the manual hint quotes the selection trimmed and cut at 120 characters followed by an ellipsis character.
  5. Gap: the selection is not cleared when the fragment changes (Next fragment), so a stale selection from the previous fragment can be sent with the next action; fix: clear on fragment change.
  6. Gap: a selection that crosses out of the fragment box (dragging into the toolbar) is still stored, because `window.getSelection()` is global; fix: accept the selection only when its range lies within the box.
  7. Rule: the selection limit is 2000 characters for AI helpers and 4000 for a highlight (proposal); over the limit the button says how much was cut.
  8. Rule: the selected text is shown to the user in a labeled line ('Selected: 84 characters') that a screen reader can read, so the state is not only the button wording.
  9. Rule: right to left selections (Arabic) keep their logical order in `selected`.
- **Data:** State `selected: string`; proposed `selection {text, startOffset, endOffset, fragmentPosition}`.
- **API and events:** POST `/api/reading/highlights` with `text?` (exists); AI helper request uses the selected text.
- **UI:** Fragment box, a status line with the selected character count, button label '(from selection)' or '(auto)'.
- **Repo placement:** `packages/core/src/selection/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SLC-001
- **Acceptance:**
  - [ ] A mouse selection of 40 characters sets `selected` to those 40 characters and relabels the button.
  - [ ] A keyboard selection (Shift+Right x 10) sets `selected` to 10 characters after the fix.
  - [ ] A touch selection sets `selected` after the fix.
  - [ ] Next fragment clears `selected`.
  - [ ] A selection dragged outside the box is ignored.
  - [ ] A selection of 2500 characters sent to AI is cut to 2000 and the UI says so.
  - [ ] Arabic text selection keeps logical order.
- **Test plan:** Named cases (component test with jsdom ranges): `mouseup_sets_selected`, `mouseup_collapsed_clears_selected`, `keyboard_selection_sets_selected` (expected fail today), `touch_selection_sets_selected` (expected fail today), `next_fragment_clears_selected` (expected fail today), `selection_outside_box_ignored` (expected fail today), `ai_helper_uses_first_2000_when_empty`, `manual_hint_cut_120`, `selection_cut_2000_notice`, `arabic_selection_logical_order`, `extract_with_selection_posts_text`, `extract_without_selection_posts_none`.
- **Sources:** `apps/web/app/reading/page.tsx` (read, lines about 89, 275, 387, 406, 476, 745 to 780).
- **Baseline:** `[~]` mouse selection into highlights and AI helpers exists (verified in `apps/web/app/reading/page.tsx`); keyboard and touch selection, clearing on fragment change, the in box check, limits and the count line are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
