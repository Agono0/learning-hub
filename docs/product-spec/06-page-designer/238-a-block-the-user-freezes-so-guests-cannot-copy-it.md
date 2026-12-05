# 06.238 Page designer: a block the user freezes so guests cannot copy it

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user hides from the page is DSG-14100, a guest's own view is DSG-21503, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23800 A block the user freezes so guests cannot copy it

- **Parent / sub-features:** child of DSG-21503, children DSG-23800.1 (the freeze), DSG-23800.2 (the reader), DSG-23800.3 (limits)
- **What it does:** Lets a user show a block to guests and stop it being selected or copied, and never hides it from them.
- **Rules and edge cases:**
  - 1. A frozen block shows to a guest like any other block and the app never hides it, on the rule in DSG-21503.
  - 2. The app never lets a guest select a frozen block's own text, on the rule in DSG-23801.
  - 3. A guest who copies the whole page gets the frozen block's own text anyway, on the rule in DSG-23803.
  - 4. The app never freezes a block for the page's own owner.
  - 5. A frozen block's own image cannot be opened large by a guest, on the rule in DSG-22401.
  - 6. The app never says the block is frozen, on the rule in DSG-23804.
  - 7. A user who unfreezes a block leaves it as any other block, on the rule in DSG-23802.
- **Data:** the block's own freeze.
- **API and events:** none.
- **UI:** the page; states: frozen, not frozen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's freeze; `apps/web/app/globals.css` for the selection.
- **Dependencies:** DSG-21503.
- **Acceptance:**
  - [ ] Block shown.
  - [ ] Not selectable.
  - [ ] Whole page copy still holds it.
  - [ ] Owner can select.
  - [ ] Nothing said.
- **Test plan:** unit (freeze stored), manual script (freeze a block and open the page as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a frozen block.
- **Arabic and RTL:** Direction independent.

### DSG-23801 A frozen block a guest reads

- **Parent / sub-features:** child of DSG-23800, children DSG-23801.1 (the read), DSG-23801.2 (the reader), DSG-23801.3 (limits)
- **What it does:** Keeps a frozen block readable for a guest, and never makes it harder to read than any other block.
- **Rules and edge cases:**
  - 1. A guest reads a frozen block at the page's own text size and contrast, on the rule in DSG-23800.
  - 2. The app never blurs or covers a frozen block's own text.
  - 3. A guest who presses a frozen block's own link follows it, on the rule in DSG-6600.
  - 4. The app never stops a guest's own screen reader from reading a frozen block, on the rule in DSG-23800.
  - 5. A guest who searches inside the page finds a frozen block's own words, on the rule in DSG-21101.
  - 6. The app never shows a frozen block to a guest in a way the page's own contrast check would fail, on the rule in DSG-9200.
  - 7. A page whose every block is frozen reads like any other page to a guest.
- **Data:** the block's own freeze.
- **API and events:** none.
- **UI:** the page; states: guest reading a frozen block.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's freeze.
- **Dependencies:** DSG-23800.
- **Acceptance:**
  - [ ] Readable.
  - [ ] Not blurred.
  - [ ] Links work.
  - [ ] Screen reader works.
  - [ ] Search finds it.
- **Test plan:** unit (rendered text), manual script (read a frozen block as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a guest reading a frozen block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23802 A frozen block the user edits

- **Parent / sub-features:** child of DSG-23800, children DSG-23802.1 (the edit), DSG-23802.2 (the user), DSG-23802.3 (limits)
- **What it does:** Lets the page's own owner change a frozen block, and never makes them unfreeze it first.
- **Rules and edge cases:**
  - 1. The owner changes a frozen block's own text as they would any block, on the rule in DSG-23800.
  - 2. The app never changes a frozen block's own freeze when the owner edits it.
  - 3. A frozen block the owner deletes goes with the page's own history showing it, on the rule in DSG-4300.
  - 4. The app never shows the owner a frozen block as read only.
  - 5. A block the owner copies keeps its own freeze in the copy, on the rule in DSG-23300.
  - 6. The app never freezes a block the owner pastes from another page.
  - 7. A frozen block moved to another tab keeps its own freeze, on the rule in DSG-23600.
- **Data:** the block's own freeze.
- **API and events:** none.
- **UI:** the page; states: owner editing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's freeze.
- **Dependencies:** DSG-23800.
- **Acceptance:**
  - [ ] Editable by the owner.
  - [ ] Freeze kept.
  - [ ] Copy keeps it.
  - [ ] Paste does not freeze.
  - [ ] Tab move keeps it.
- **Test plan:** unit (owner edit path), manual script (edit a frozen block as the owner).
- **Sources:** our design.
- **Baseline:** no rule covers a frozen block the owner edits at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23803 A frozen block in a printout

- **Parent / sub-features:** child of DSG-23800, children DSG-23803.1 (the printout), DSG-23803.2 (the reader), DSG-23803.3 (limits)
- **What it does:** Prints a frozen block like any other, and never prints a mark that says it cannot be copied.
- **Rules and edge cases:**
  - 1. A printed page shows a frozen block's own text like any other block, on the rule in DSG-20104.
  - 2. The app never prints a mark beside a frozen block.
  - 3. The app never leaves a frozen block out of a printout.
  - 4. A page printed on another paper size keeps a frozen block whole, on the rule in DSG-17700.
  - 5. The app never prints a frozen block's own image at a different size from any other image, on the rule in DSG-11803.
  - 6. A guest who prints the page gets the same printout as the owner, on the rule in DSG-21503.
  - 7. The app never prints a frozen block's own alt text in place of the block.
- **Data:** the block's own freeze.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's freeze.
- **Dependencies:** DSG-23800.
- **Acceptance:**
  - [ ] Printed like any block.
  - [ ] No mark.
  - [ ] Never left out.
  - [ ] Whole on the page.
  - [ ] Same for guest and owner.
- **Test plan:** unit (print path), manual script (print a page with a frozen block).
- **Sources:** our design.
- **Baseline:** no rule covers a frozen block in a printout at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23804 What a freeze never changes

- **Parent / sub-features:** child of DSG-23800, children DSG-23804.1 (the limits), DSG-23804.2 (the reader), DSG-23804.3 (limits)
- **What it does:** Keeps a freeze a small limit on selecting text, and never a way to keep a page's own words out of a reader's hands.
- **Rules and edge cases:**
  - 1. A freeze never changes a block's own text, on the rule in DSG-9200.
  - 2. A freeze never hides a block from a guest, on the rule in DSG-21503.
  - 3. A freeze never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A freeze never changes the page's own history, on the rule in DSG-4300.
  - 5. A freeze never changes what a search inside the page finds, on the rule in DSG-21101.
  - 6. A freeze never reaches a block the user did not freeze, on the rule in DSG-23800.
  - 7. A freeze never changes what a guest's own screen reader reads, on the rule in DSG-23801.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any freeze.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's freeze.
- **Dependencies:** DSG-23800.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Block still shown.
  - [ ] Count unchanged.
  - [ ] History clean.
  - [ ] Screen reader unchanged.
- **Test plan:** unit (no stored change beyond the freeze), manual script (freeze a block and read the page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers what a freeze never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
