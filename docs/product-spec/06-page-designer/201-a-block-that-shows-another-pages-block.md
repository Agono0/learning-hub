# 06.201 Page designer: a block that shows another page's block

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Blocks are stored through `packages/db/src/repos/canvas.ts`, the access states are DSG-4200, and a block moved between pages is DSG-9400.

### DSG-20100 A block that shows another page's block

- **Parent / sub-features:** child of DSG-8800, children DSG-20100.1 (the reference), DSG-20100.2 (the reader), DSG-20100.3 (limits)
- **What it does:** Draws a block from another page inside the page the reader is on, and keeps it in step with the page it comes from.
- **Rules and edge cases:**
  - 1. The block shows what the page it comes from holds now, and the app never keeps a copy of the other block's text.
  - 2. The app never lets a reader edit the other page's block from the page they are on, and it never opens an editor inside the reference.
  - 3. A change on the page the block comes from shows on every page that shows it, and the app never asks the reader to refresh.
  - 4. The reference shows the block's own kind and never the page's own frame around it.
  - 5. A block that shows a block on the same page is refused and the app says so in one line.
  - 6. The app never counts a reference twice in a page's own word count, on the rule in DSG-16100.
  - 7. A reference the reader may not see draws nothing and the app never shows the block's text to them, on the rule in DSG-4200.
- **Data:** the reference to the other page's block.
- **API and events:** none.
- **UI:** the page; states: reference drawn, reference refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks and their references.
- **Dependencies:** DSG-8800, DSG-4200.
- **Acceptance:**
  - [ ] Live block shown.
  - [ ] Not editable here.
  - [ ] Changes appear.
  - [ ] Same-page reference refused.
  - [ ] No text to a reader without access.
- **Test plan:** unit (reference resolution), manual script (edit the source block and read the page that shows it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks at commit 37105ab and no rule covers a block that shows another page's block.
- **Arabic and RTL:** The block keeps its own direction inside the page that shows it.

### DSG-20101 A block that shows a page the reader may not open

- **Parent / sub-features:** child of DSG-20100, children DSG-20101.1 (the access), DSG-20101.2 (the reader), DSG-20101.3 (limits)
- **What it does:** Keeps a reference quiet when the reader may not open the page it comes from, and never leaks the block's text through it.
- **Rules and edge cases:**
  - 1. A reader who may not open the source page sees nothing of its block and the app never draws the text greyed out.
  - 2. The app never shows the source page's name beside the empty reference, on the rule in DSG-19600.
  - 3. The app never says a reference exists and is hidden from the reader.
  - 4. A reader whose access is granted sees the block from their next load and the app never fills it in on a page already open.
  - 5. The app never counts a hidden reference in the page's own word count.
  - 6. A guest sees a reference only when the source page is shared with the same guest link, on the rule in DSG-4800.
  - 7. The app never leaves a gap where the reference would be and draws the page as if it were not there.
- **Data:** the reference and the reader's own access.
- **API and events:** none.
- **UI:** the page; states: shown, hidden.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks and their references.
- **Dependencies:** DSG-20100, DSG-4200.
- **Acceptance:**
  - [ ] Nothing drawn.
  - [ ] Source name hidden.
  - [ ] Nothing said.
  - [ ] Access change applies on load.
  - [ ] No gap.
- **Test plan:** unit (reference under an access check), manual script (open a page with a reference as a reader without access).
- **Sources:** our design.
- **Baseline:** no rule covers a reference to a page the reader may not open at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** Direction independent.

### DSG-20102 The block on the page it comes from is deleted

- **Parent / sub-features:** child of DSG-20100, children DSG-20102.1 (the delete), DSG-20102.2 (the page), DSG-20102.3 (limits)
- **What it does:** Leaves a page readable when the block it shows is deleted, and never turns the reference into a broken block.
- **Rules and edge cases:**
  - 1. A deleted source block leaves the page's own layout as it was and the app never closes the gap by moving the blocks below up.
  - 2. The owner sees one line naming the missing block and the app never shows that line to a guest.
  - 3. The app never draws the last text the block had, because that would be a copy, on the rule in DSG-20100.
  - 4. The app never deletes the reference on its own and leaves the owner to remove it.
  - 5. Undoing the delete on the source page brings the block back on every page that shows it, and the app never asks the owner to reconnect it.
  - 6. A source page deleted whole leaves the same mark and the app never says which page it was, on the rule in DSG-20101.
  - 7. The app never writes a history entry on the page that shows the block, on the rule in DSG-2200.
- **Data:** the reference and the source block's state.
- **API and events:** none.
- **UI:** the page; states: reference drawn, source missing.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks and their references.
- **Dependencies:** DSG-20100, DSG-2200.
- **Acceptance:**
  - [ ] Layout kept.
  - [ ] Owner told once.
  - [ ] No copy of the text.
  - [ ] Reference kept.
  - [ ] Undo restores it.
- **Test plan:** unit (missing source), manual script (delete a source block and open a page that shows it).
- **Sources:** our design.
- **Baseline:** no rule covers a deleted source block at commit 37105ab; blocks live in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20103 Two blocks that show each other

- **Parent / sub-features:** child of DSG-20100, children DSG-20103.1 (the loop), DSG-20103.2 (the reader), DSG-20103.3 (limits)
- **What it does:** Stops two blocks from showing each other, so a page cannot draw itself forever.
- **Rules and edge cases:**
  - 1. A block that would show a block which already shows it is refused and the app says so in one line.
  - 2. The refusal comes before the reference is saved and the app never saves it and then drops it.
  - 3. The app never shows a reference once and then stops, because a reader would see one page twice.
  - 4. A reference that would close a loop of three pages is refused the same way, and the app never follows a loop part way.
  - 5. The app never limits the depth of references and instead refuses the loop itself.
  - 6. A loop made by a change on the source page leaves both pages readable and the app drops the newer reference.
  - 7. The app never asks the reader to choose which reference to keep.
- **Data:** the references between blocks.
- **API and events:** none.
- **UI:** the page; states: reference allowed, reference refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the references.
- **Dependencies:** DSG-20100.
- **Acceptance:**
  - [ ] Loop refused.
  - [ ] Refused before saving.
  - [ ] Three-page loop refused.
  - [ ] Pages stay readable.
  - [ ] Nothing asked.
- **Test plan:** unit (loop detection), manual script (try to make two blocks show each other).
- **Sources:** our design.
- **Baseline:** no rule covers two blocks showing each other at commit 37105ab; the references are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20104 The block on a page printed

- **Parent / sub-features:** child of DSG-20100, children DSG-20104.1 (the print), DSG-20104.2 (the paper), DSG-20104.3 (limits)
- **What it does:** Prints a reference as the block it shows at the moment of printing, and never prints the source page's own frame or name.
- **Rules and edge cases:**
  - 1. The printed page carries the block as it stood when the print was asked for and the app never prints an older copy.
  - 2. The print carries no link back to the source page and the app never prints the source page's name.
  - 3. A reference the reader may not see prints nothing, on the rule in DSG-20101.
  - 4. A missing source block prints the owner's own mark and the app never prints the block's last text, on the rule in DSG-20102.
  - 5. The block keeps its own direction on paper and the app never flips it for the page.
  - 6. The app prints the same reference the same way twice for the same page.
  - 7. A page printed with a reference keeps the page's own numbering, on the rule in DSG-19802.
- **Data:** none beyond the page itself.
- **API and events:** none.
- **UI:** the print output; states: reference printed, reference missing.
- **Repo placement:** `apps/web/app/globals.css` for the print rules; db repo `packages/db/src/repos/canvas.ts` for the references.
- **Dependencies:** DSG-20100, DSG-19802.
- **Acceptance:**
  - [ ] Current block printed.
  - [ ] No source name.
  - [ ] Hidden reference silent.
  - [ ] Missing source marked.
  - [ ] Same twice.
- **Test plan:** manual script (print a page with a reference), unit (reference at print time).
- **Sources:** our design.
- **Baseline:** `apps/web/app/globals.css` holds the print rules at commit 37105ab and no rule covers printing a reference.
- **Arabic and RTL:** The printed block keeps its own direction.
