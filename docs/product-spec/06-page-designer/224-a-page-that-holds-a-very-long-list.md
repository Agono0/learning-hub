# 06.224 Page designer: a page that holds a very long list

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A list of links is DSG-14003, a block the user collapses is DSG-21100, and a page's own word count is DSG-16100.

### DSG-22400 A page that holds a very long list

- **Parent / sub-features:** child of DSG-14003, children DSG-22400.1 (the list), DSG-22400.2 (the reader), DSG-22400.3 (limits)
- **What it does:** Keeps a list of hundreds of items readable, and never makes a reader wait for all of them before the page opens.
- **Rules and edge cases:**
  - 1. A long list shows its first items and the page opens without waiting for the rest.
  - 2. The app never shows a reader a list that jumps as the rest arrives.
  - 3. The app never numbers a long list twice while it fills.
  - 4. A reader who scrolls to the end of a long list finds its last item and the app never stops short.
  - 5. The app never cuts a long list at a set number of items without a sign that more exist.
  - 6. A long list keeps its own order and the app never sorts it, on the rule in DSG-13300.
  - 7. The app never counts a list's own items in the page's own count of words, on the rule in DSG-16100.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: filling, whole.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks; `apps/web/src/lib/query-keys.ts` for the page's cache.
- **Dependencies:** DSG-14003.
- **Acceptance:**
  - [ ] Opens at once.
  - [ ] No jump.
  - [ ] Numbers once.
  - [ ] End reachable.
  - [ ] Order kept.
- **Test plan:** unit (long list render), manual script (open a page with three hundred list items).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's blocks at commit 37105ab and no rule covers a very long list.
- **Arabic and RTL:** The list's own markers sit on the side the page's direction begins at.

### DSG-22401 A list the reader jumps through

- **Parent / sub-features:** child of DSG-22400, children DSG-22401.1 (the jump), DSG-22401.2 (the reader), DSG-22401.3 (limits)
- **What it does:** Lets a reader reach the middle of a long list without scrolling past everything, and never moves their place when they come back.
- **Rules and edge cases:**
  - 1. A reader who jumps to an item finds it at the top of the screen and the app never lands them a few items short.
  - 2. The app never changes the list's own order through a jump.
  - 3. A reader who jumps back keeps their earlier place in the page.
  - 4. The app never counts a jump as a reading of every item between.
  - 5. A jump to an item that is no longer in the list says so once and the app never shows an empty screen.
  - 6. The app never loads the whole list to make one jump.
  - 7. A jump inside a long list and a search inside the page lead to the same place, on the rule in DSG-21101.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: jumping.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks; the page in `apps/web/src/components`.
- **Dependencies:** DSG-22400.
- **Acceptance:**
  - [ ] Lands on the item.
  - [ ] Order kept.
  - [ ] Place kept.
  - [ ] Missing item handled.
  - [ ] Nothing loaded whole.
- **Test plan:** unit (jump to an item), manual script (jump into the middle of a long list and back).
- **Sources:** our design.
- **Baseline:** no rule covers jumping through a long list at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22402 A long list on a narrow screen

- **Parent / sub-features:** child of DSG-22400, children DSG-22402.1 (the screen), DSG-22402.2 (the reader), DSG-22402.3 (limits)
- **What it does:** Keeps a long list's items readable on a phone, and never lets an item's own text push the list sideways.
- **Rules and edge cases:**
  - 1. A list item's own long text wraps inside the screen and the app never scrolls the list sideways, on the rule in DSG-14502.
  - 2. The app never cuts an item's own text to one line with no way to read the rest.
  - 3. A list's own markers stay with their items on a narrow screen.
  - 4. The reader's own text size keeps the list in one column, on the rule in DSG-21000.
  - 5. The app never shortens a long list to fit a phone.
  - 6. A list inside another list keeps its own indents on a phone, on the rule in DSG-21401.
  - 7. The app never shows a reader a list whose own numbers run off the screen.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: narrow screen.
- **Repo placement:** `apps/web/app/globals.css` for the list's own width; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-22400.
- **Acceptance:**
  - [ ] Text wraps.
  - [ ] No sideways scroll.
  - [ ] Markers with items.
  - [ ] One column.
  - [ ] Nothing shortened.
- **Test plan:** unit (narrow width), manual script (read a long list on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a long list on a narrow screen at commit 37105ab.
- **Arabic and RTL:** The list follows the page's direction.

### DSG-22403 A long list in a printout

- **Parent / sub-features:** child of DSG-22400, children DSG-22403.1 (the printout), DSG-22403.2 (the reader), DSG-22403.3 (limits)
- **What it does:** Prints every item of a long list, and never stops at the first page.
- **Rules and edge cases:**
  - 1. A printed page holds every item of a long list, on the rule in DSG-20104.
  - 2. The app never drops an item the reader has not scrolled to.
  - 3. A list that spans two printed pages keeps its own numbering across them, on the rule in DSG-21703.
  - 4. The app never repeats a list's own first items on the second page.
  - 5. A list printed on another paper size keeps its own order, on the rule in DSG-17700.
  - 6. The app never prints a sign that more items exist on the sheet.
  - 7. The app never prints a list's own marker twice for one item.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-22400.
- **Acceptance:**
  - [ ] Every item printed.
  - [ ] Numbering continues.
  - [ ] Nothing repeated.
  - [ ] Order kept.
  - [ ] One marker per item.
- **Test plan:** unit (print a long list), manual script (print a page with a list of two hundred items).
- **Sources:** our design.
- **Baseline:** no rule covers a long list in a printout at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22404 What a long list never changes

- **Parent / sub-features:** child of DSG-22400, children DSG-22404.1 (the limits), DSG-22404.2 (the reader), DSG-22404.3 (limits)
- **What it does:** Keeps a long list a set of items in the page, and never a change to what the page says or to its record.
- **Rules and edge cases:**
  - 1. A long list never changes the page's own other blocks or their order.
  - 2. A long list never changes its own items' words through how it is shown, on the rule in DSG-22402.
  - 3. A long list never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A long list never changes what a search inside the page finds, on the rule in DSG-21101.
  - 5. A long list never changes the page's own history, on the rule in DSG-4300.
  - 6. A long list never changes what a guest sees of the page, on the rule in DSG-21503.
  - 7. A long list never changes a block the user did not put it in.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any list.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-22400.
- **Acceptance:**
  - [ ] Other blocks untouched.
  - [ ] Words kept.
  - [ ] Count unchanged.
  - [ ] History clean.
  - [ ] Guest sees the same.
- **Test plan:** unit (no stored change), manual script (read a page with a long list on two devices).
- **Sources:** our design.
- **Baseline:** no rule covers what a long list never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
