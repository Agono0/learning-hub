# 06.260 Page designer: a block whose own words the user highlights for a reader

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own formatting is DSG-8700, its own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-26000 A block whose own words the user highlights for a reader

- **Parent / sub-features:** child of DSG-8700, children DSG-26000.1 (the highlight), DSG-26000.2 (the user), DSG-26000.3 (limits)
- **What it does:** Lets a user mark a few of a block's own words as worth a reader's attention, and never changes what those words say.
- **Rules and edge cases:**
  - 1. A user highlights words and the block's own text stays the same, on the rule in DSG-9200.
  - 2. The app never changes a block's own kind through a highlight, on the rule in DSG-26004.
  - 3. A user who highlights words sees them marked at once, on the rule in DSG-8700.
  - 4. The app never highlights a whole block when the user marked a few words, on the rule in DSG-26000.
  - 5. A highlighted block keeps its own place in the page's own order, on the rule in DSG-21101.
  - 6. The app never counts a highlight as a change to the page's own count of words, on the rule in DSG-16104.
  - 7. A user who removes a highlight gets plain words back, on the rule in DSG-26001.
- **Data:** the block's own highlight.
- **API and events:** none.
- **UI:** the page; states: highlighted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own highlight.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Words marked.
  - [ ] Text unchanged.
  - [ ] Whole block not marked.
  - [ ] Place kept.
  - [ ] Removable.
- **Test plan:** unit (highlight stored), manual script (highlight three words in a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own record at commit 37105ab and no rule covers a highlight.
- **Arabic and RTL:** The mark follows the page's own direction.

### DSG-26001 A highlight the user removes

- **Parent / sub-features:** child of DSG-26000, children DSG-26001.1 (the removal), DSG-26001.2 (the user), DSG-26001.3 (limits)
- **What it does:** Takes a highlight off a block's own words and never touches the words themselves.
- **Rules and edge cases:**
  - 1. Removing a highlight leaves the block's own words as they were, on the rule in DSG-9200.
  - 2. The app never leaves a shade of the highlight behind, on the rule in DSG-26004.
  - 3. A user who removes a highlight on a block with two sees the other one kept, on the rule in DSG-26000.
  - 4. The app never counts a removal as a change to the block's own text, on the rule in DSG-4300.
  - 5. A user who removes a highlight after printing a page keeps the printed copy as it was, on the rule in DSG-20104.
  - 6. The app never asks the user to confirm a removal they asked for.
  - 7. A removed highlight leaves the page's own count of words as it was, on the rule in DSG-16104.
- **Data:** the block's own highlight.
- **API and events:** none.
- **UI:** the page; states: highlight removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own highlight.
- **Dependencies:** DSG-26000.
- **Acceptance:**
  - [ ] Words unchanged.
  - [ ] No shade left.
  - [ ] Other highlight kept.
  - [ ] Printed copy kept.
  - [ ] Count unchanged.
- **Test plan:** unit (removal path), manual script (remove a highlight and read the block).
- **Sources:** our design.
- **Baseline:** no rule covers a highlight the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26002 A highlight a guest reads

- **Parent / sub-features:** child of DSG-26000, children DSG-26002.1 (the guest), DSG-26002.2 (the user), DSG-26002.3 (limits)
- **What it does:** Shows a guest the highlighted words and never the editor's own colour around them.
- **Rules and edge cases:**
  - 1. A guest sees the highlighted words marked, on the rule in DSG-21503.
  - 2. The app never shows a guest the editor's own selection colour, on the rule in DSG-26004.
  - 3. A user who shares a page with highlights sees them in the preview, on the rule in DSG-21304.
  - 4. The app never drops a highlight from a guest's view, on the rule in DSG-26000.
  - 5. A guest who copies the page's own text gets the words without the mark, on the rule in DSG-21304.
  - 6. The app never lets a guest add a highlight, on the rule in DSG-21503.
  - 7. A guest who prints a page with highlights prints them only when the page asks, on the rule in DSG-20104.
- **Data:** the block's own highlight.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own highlight.
- **Dependencies:** DSG-26000.
- **Acceptance:**
  - [ ] Marks shown.
  - [ ] Editor colour hidden.
  - [ ] Preview matches.
  - [ ] Nothing dropped.
  - [ ] Guests cannot add.
- **Test plan:** unit (guest path), manual script (open a shared page with highlights).
- **Sources:** our design.
- **Baseline:** no rule covers a highlight a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26003 A highlight in a block the user copies

- **Parent / sub-features:** child of DSG-26000, children DSG-26003.1 (the copy), DSG-26003.2 (the user), DSG-26003.3 (limits)
- **What it does:** Keeps a highlight with a copied block and never carries it to a block the user did not copy.
- **Rules and edge cases:**
  - 1. A copied block keeps its own highlight, on the rule in DSG-26000.
  - 2. The app never applies one block's own highlight to another, on the rule in DSG-26004.
  - 3. A user who copies a highlighted block into another page finds it highlighted there, on the rule in DSG-9400.
  - 4. The app never changes the source block when its copy is made, on the rule in DSG-9200.
  - 5. A copied block whose own highlight was removed shows plain words in the new place, on the rule in DSG-26001.
  - 6. The app never counts a copy as two highlights, on the rule in DSG-26000.
  - 7. A block copied twice carries one highlight setting, on the rule in DSG-26003.
- **Data:** the block's own highlight.
- **API and events:** none.
- **UI:** the page; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own highlight.
- **Dependencies:** DSG-26000.
- **Acceptance:**
  - [ ] Copy keeps it.
  - [ ] Others untouched.
  - [ ] Shown in the new page.
  - [ ] Source untouched.
  - [ ] One setting.
- **Test plan:** unit (copy path), manual script (copy a highlighted block).
- **Sources:** our design.
- **Baseline:** no rule covers a highlight in a copied block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26004 What a highlight never changes

- **Parent / sub-features:** child of DSG-26000, children DSG-26004.1 (the limits), DSG-26004.2 (the user), DSG-26004.3 (limits)
- **What it does:** Keeps a highlight a mark on words, and never a change to the block, the page's own record, or what a reader can read.
- **Rules and edge cases:**
  - 1. A highlight never changes the block's own words, on the rule in DSG-9200.
  - 2. A highlight never changes the block's own place in the order, on the rule in DSG-21101.
  - 3. A highlight never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A highlight never changes what a guest can read, on the rule in DSG-26002.
  - 5. A highlight never changes a block's own comments, on the rule in DSG-18000.
  - 6. A highlight never changes what a printout holds beyond the mark, on the rule in DSG-20104.
  - 7. A highlight never changes a block's own links, on the rule in DSG-6600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any highlight.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own highlight.
- **Dependencies:** DSG-26000.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Place kept.
  - [ ] Count unchanged.
  - [ ] Guests unaffected.
  - [ ] Links kept.
- **Test plan:** unit (no stored change beyond the mark), manual script (highlight words and read the page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers what a highlight never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
