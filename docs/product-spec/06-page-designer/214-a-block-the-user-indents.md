# 06.214 Page designer: a block the user indents

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block dragged to a new place is DSG-14900, a block's own settings live in `packages/db/src/repos/canvas.ts`, and a split block is DSG-14803.

### DSG-21400 A block the user indents

- **Parent / sub-features:** child of DSG-14900, children DSG-21400.1 (the block), DSG-21400.2 (the reader), DSG-21400.3 (limits)
- **What it does:** Lets a user set a block in from the page's edge, and keeps the indent inside the page instead of pushing the block off it.
- **Rules and edge cases:**
  - 1. An indent moves the block's own edge and the app never moves the page's other blocks with it.
  - 2. The app never lets an indent push a block past the page's own right edge.
  - 3. The app never stores the indent as spaces in front of the text and keeps it as the block's own setting.
  - 4. A block the user indents keeps its own text and its own place in the page.
  - 5. The app never indents a block on a screen too narrow to show the indent and the text, on the rule in DSG-14902.
  - 6. The app never shows the indent to a reader as a change to the page, on the rule in DSG-21403.
  - 7. The app never changes the block's own size with the indent, on the rule in DSG-21001.
- **Data:** the block's own indent.
- **API and events:** none.
- **UI:** the page; states: no indent, indented.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; `apps/web/app/globals.css` for the page's own width.
- **Dependencies:** DSG-14900.
- **Acceptance:**
  - [ ] Only that block moves.
  - [ ] Never off the page.
  - [ ] Stored as a setting.
  - [ ] Text kept.
  - [ ] Narrow screen handled.
- **Test plan:** unit (indent stored), manual script (indent a block on a phone and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's settings at commit 37105ab and no rule covers an indent.
- **Arabic and RTL:** The indent starts from the edge the page's direction begins at.

### DSG-21401 Indenting a block under a list item

- **Parent / sub-features:** child of DSG-21400, children DSG-21401.1 (the list), DSG-21401.2 (the reader), DSG-21401.3 (limits)
- **What it does:** Keeps a block indented under the list item it belongs to, and never lets it fall under a different item.
- **Rules and edge cases:**
  - 1. A block indented under a list item stays under it when the list is reordered and the app never leaves it behind.
  - 2. The app never shows the block under the item after the one it was set beneath.
  - 3. A list item the user removes takes its indented block with it and the app never leaves the block alone on the page.
  - 4. The app never lets an indented block break the list's own numbering, on the rule in DSG-19802.
  - 5. A list item the user indents takes its own block with it.
  - 6. The app never shows an indented block as a new list item.
  - 7. The app never counts an indented block as part of the list item's own text, on the rule in DSG-16100.
- **Data:** the block's own indent and the item it belongs to.
- **API and events:** none.
- **UI:** the page; states: list with an indented block.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings and the list.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] Stays under its item.
  - [ ] Reorder keeps it.
  - [ ] Item removal takes it.
  - [ ] Numbering kept.
  - [ ] Not counted as text.
- **Test plan:** unit (list reorder with an indented block), manual script (indent a block under a list item and reorder the list).
- **Sources:** our design.
- **Baseline:** no rule covers a block indented under a list item at commit 37105ab.
- **Arabic and RTL:** The block sits on the side the list's own markers use.

### DSG-21402 An indent that the page cannot hold

- **Parent / sub-features:** child of DSG-21400, children DSG-21402.1 (the page), DSG-21402.2 (the reader), DSG-21402.3 (limits)
- **What it does:** Stops an indent before it makes a block too narrow to read, and tells the user in one line.
- **Rules and edge cases:**
  - 1. The app stops an indent at the point where a block's own line would hold too few words and says so once.
  - 2. The app never lets a block's text wrap one word to a line.
  - 3. The app never shortens a block's words to fit an indent.
  - 4. The user can still set the indent back and the app never keeps the limit as a setting.
  - 5. The app never shows the limit to the page's other readers.
  - 6. A block whose own text is long reaches the limit sooner and the app says so the same way.
  - 7. The app never applies the limit to a block the user dragged rather than indented, on the rule in DSG-14903.
- **Data:** the block's own indent.
- **API and events:** none.
- **UI:** the page; states: indent at the limit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; `apps/web/app/globals.css` for the page's width.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] Limit stops the indent.
  - [ ] Said once.
  - [ ] No wrapping to one word.
  - [ ] Text not shortened.
  - [ ] Others do not see it.
- **Test plan:** unit (indent limit), manual script (indent a block as far as it goes on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers an indent the page cannot hold at commit 37105ab.
- **Arabic and RTL:** The limit is measured from the page's own beginning edge.

### DSG-21403 An indented block in a copy or a printout

- **Parent / sub-features:** child of DSG-21400, children DSG-21403.1 (the copy), DSG-21403.2 (the reader), DSG-21403.3 (limits)
- **What it does:** Carries an indent into a copy and a printout, and never lets it become a column of spaces.
- **Rules and edge cases:**
  - 1. A copy of the page keeps the block's indent as the block's own setting and the app never copies it as spaces.
  - 2. A printed page shows the block at its indent and the app never prints it against the edge, on the rule in DSG-20104.
  - 3. The app never prints an indent wider than the sheet holds, on the rule in DSG-17700.
  - 4. A reader who copies the block's text alone gets no leading spaces.
  - 5. The app never lets an indent turn into a quote in a page the text is pasted into.
  - 6. A page exported with an indented block keeps the block's own setting, on the rule in DSG-17802.
  - 7. The app never shows the indent differently for a guest, on the rule in DSG-21002.
- **Data:** the block's own indent.
- **API and events:** none.
- **UI:** the page; states: copied, printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] Copy keeps the setting.
  - [ ] No spaces copied.
  - [ ] Print shows it.
  - [ ] Sheet width respected.
  - [ ] Guest sees the same.
- **Test plan:** unit (copy with an indent), manual script (print a page with an indented block).
- **Sources:** our design.
- **Baseline:** no rule covers an indent in a copy or a printout at commit 37105ab.
- **Arabic and RTL:** The indent mirrors with the page's direction.

### DSG-21404 Removing an indent

- **Parent / sub-features:** child of DSG-21400, children DSG-21404.1 (the undo), DSG-21404.2 (the user), DSG-21404.3 (limits)
- **What it does:** Puts an indented block back against the page's edge in one step, and never leaves a block set in by a step the user did not make.
- **Rules and edge cases:**
  - 1. One control returns the block to the page's edge and the app never asks the user to step the indent back one at a time.
  - 2. The block keeps its own text and its own place in the page.
  - 3. The app never removes an indent from a block the user did not pick.
  - 4. A block indented under a list item leaves the list when its indent goes and the app never leaves it half under the item, on the rule in DSG-21401.
  - 5. The app never counts removing an indent as a change to the block's text, on the rule in DSG-21304.
  - 6. A removal the user undoes puts the block back where it was and the app never returns it to a different item.
  - 7. The app never keeps an empty indent on a block after the removal.
- **Data:** the block's own indent.
- **API and events:** none.
- **UI:** the page; states: indented, at the edge.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] One step back.
  - [ ] Text kept.
  - [ ] Only the chosen block.
  - [ ] List relation cleared.
  - [ ] Undo restores it.
- **Test plan:** unit (indent removed), manual script (indent a block, remove it, undo).
- **Sources:** our design.
- **Baseline:** no rule covers removing an indent at commit 37105ab.
- **Arabic and RTL:** Direction independent.
