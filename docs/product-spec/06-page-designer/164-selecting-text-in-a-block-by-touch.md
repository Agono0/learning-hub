# 06.164 Page designer: selecting text in a block by touch

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Moving a block with the arrow keys is DSG-11600 and text editing is DSG-3400. Text is stored through `packages/db/src/repos/canvas.ts`.

### DSG-16400 Selecting text in a block by touch

- **Parent / sub-features:** child of DSG-3400, children DSG-16400.1 (the selection), DSG-16400.2 (the handles), DSG-16400.3 (limits)
- **What it does:** Lets a user select a range of text with two handles on a touch screen.
- **Rules and edge cases:**
  - 1. A selection made by touch covers the words between its two handles and the app never includes the word under the far handle.
  - 2. The app keeps the handles where the user left them and the app never snaps them to the block's edges.
  - 3. The app shows the selection with the page's own selection colour and the app never uses a colour a reader cannot see, on the rule in DSG-9300.
  - 4. The app never selects the whole block when the user drags a handle past its edge.
  - 5. The app keeps the selection while the user scrolls inside the block and the app never clears it on a scroll.
  - 6. The app never copies a selection the user did not ask to copy.
  - 7. The app keeps the selection's own direction in a mixed line and the app never reverses the range, on the rule in DSG-6300.
- **Data:** none.
- **API and events:** none.
- **UI:** the text block; states: selection made, selection cleared.
- **Repo placement:** web page body (path unknown at 37105ab), text block (path unknown).
- **Dependencies:** DSG-3400, DSG-9300, DSG-6300.
- **Acceptance:**
  - [ ] Exact range selected.
  - [ ] Handles kept.
  - [ ] Selection visible.
  - [ ] Kept on scroll.
  - [ ] Direction kept.
- **Test plan:** UI (a touch selection in a block), manual script (select a phrase by touch on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a touch selection at commit 37105ab.
- **Arabic and RTL:** A selection in a right to left line covers the same words from right to left and the app never shifts the range by one word.

### DSG-16401 A selection that spans two blocks

- **Parent / sub-features:** child of DSG-16400, children DSG-16401.1 (the range), DSG-16401.2 (the blocks), DSG-16401.3 (limits)
- **What it does:** Keeps a drag from one block into the next from producing a broken selection.
- **Rules and edge cases:**
  - 1. A drag from one block into the next selects to the end of the first and from the start of the second and the app never joins them into one text.
  - 2. The app never copies two blocks as one run of text.
  - 3. The app shows the selection in both blocks and the app never shows it in one and not the other.
  - 4. The app never deletes both blocks when the user presses delete on a selection across them and deletes only the selected text.
  - 5. The app never moves a block when the user drags past its edge, on the rule in DSG-14900.
  - 6. The app never shows a line about a selection across blocks.
  - 7. The app keeps each block's own direction in the selection, on the rule in DSG-6300.
- **Data:** none.
- **API and events:** none.
- **UI:** two text blocks; states: selection in one, selection across both.
- **Repo placement:** web page body (path unknown).
- **Dependencies:** DSG-16400, DSG-14900, DSG-6300.
- **Acceptance:**
  - [ ] Selection stops at each block's edge.
  - [ ] Not copied as one text.
  - [ ] Shown in both.
  - [ ] Only text deleted.
  - [ ] Directions kept.
- **Test plan:** UI (drag across two blocks), manual script (select across two blocks and press delete).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a selection across blocks at commit 37105ab.
- **Arabic and RTL:** Each block's part of the selection keeps its own direction.

### DSG-16402 A selection the user copies on a page they do not own

- **Parent / sub-features:** child of DSG-16400, children DSG-16402.1 (the copy), DSG-16402.2 (the page), DSG-16402.3 (limits)
- **What it does:** Lets a reader copy text from a shared page while keeping the page's own settings with it.
- **Rules and edge cases:**
  - 1. A reader copies a selection from a shared page and the app never blocks the copy, on the rule in DSG-2900.
  - 2. The app copies the text as plain text and the app never carries the page's own styles or its blocks.
  - 3. The app never copies a hidden block's text, on the rule in DSG-14100.
  - 4. The app never copies a block the owner restricted, on the rule in DSG-2000.
  - 5. The app keeps the text's own direction in the copy and the app never adds direction marks the user cannot see.
  - 6. The app never tells the owner that text was copied.
  - 7. The app never shows a line about copying on a shared page.
- **Data:** none.
- **API and events:** none.
- **UI:** the shared page; states: selection copied.
- **Repo placement:** web page body (path unknown).
- **Dependencies:** DSG-16400, DSG-2900, DSG-2000.
- **Acceptance:**
  - [ ] Copy allowed.
  - [ ] Plain text only.
  - [ ] Hidden text not copied.
  - [ ] Direction kept.
  - [ ] Owner not told.
- **Test plan:** unit (copy from a shared page), manual script (copy a phrase as a guest and paste it elsewhere).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a copy from a shared page at commit 37105ab.
- **Arabic and RTL:** The copied text keeps its direction when pasted into another app.

### DSG-16403 A selection left open when the page closes

- **Parent / sub-features:** child of DSG-16400, children DSG-16403.1 (the close), DSG-16403.2 (the next open), DSG-16403.3 (limits)
- **What it does:** Keeps a half made selection from coming back when the page is opened again.
- **Rules and edge cases:**
  - 1. A selection left open when the page closes is gone at the next open and the app never restores it.
  - 2. The app never saves a selection with the page and never syncs one to another device.
  - 3. The app never deletes text on the next open because a selection was left open.
  - 4. The app keeps the user's scroll place and cursor block at the next open and the app never loses them, on the rule in DSG-8200.
  - 5. The app never shows a line about a selection that was lost.
  - 6. The app never keeps a selection in the page's history, on the rule in DSG-2200.
  - 7. The app never counts a selection as an edit.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the text block; states: selection open, reopened.
- **Repo placement:** web page body (path unknown).
- **Dependencies:** DSG-16400, DSG-8200, DSG-2200.
- **Acceptance:**
  - [ ] Selection gone.
  - [ ] Not synced.
  - [ ] No text deleted.
  - [ ] Scroll place kept.
  - [ ] Not an edit.
- **Test plan:** unit (close with a selection), manual script (select text, close the app, reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a selection left open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16404 What a selection never does

- **Parent / sub-features:** child of DSG-16400, children DSG-16404.1 (no auto copy), DSG-16404.2 (no report), DSG-16404.3 (limits)
- **What it does:** Keeps a selection from copying itself, sending text or telling anyone what was selected.
- **Rules and edge cases:**
  - 1. A selection never copies itself and the app never puts text on the clipboard without the user's copy.
  - 2. The app never sends a selection anywhere and never shares it, on the rule in DSG-3800.
  - 3. The app never reports what a user selected or how much.
  - 4. The app never counts a selection as a block edit or a page change, on the rule in DSG-8500.
  - 5. The app never shows a suggestion or a menu of its own for a selection.
  - 6. The app never selects text the user did not touch.
  - 7. The help states in one sentence that a touch selection covers the words between its handles.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16400, DSG-8500.
- **Acceptance:**
  - [ ] No automatic copy.
  - [ ] Nothing sent.
  - [ ] Nothing reported.
  - [ ] No suggestion shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (select text and check the clipboard).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a selection may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
