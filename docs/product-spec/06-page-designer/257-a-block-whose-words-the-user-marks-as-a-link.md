# 06.257 Page designer: a block whose own words the user marks as a link

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own links are DSG-6600, a block's own formatting is DSG-8700, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25700 A block whose own words the user marks as a link

- **Parent / sub-features:** child of DSG-6600, children DSG-25700.1 (the mark), DSG-25700.2 (the user), DSG-25700.3 (limits)
- **What it does:** Lets a user mark a few of a block's own words as a link, and never changes the rest of the block's words.
- **Rules and edge cases:**
  - 1. A user marks words as a link and the block's own text stays the same, on the rule in DSG-8700.
  - 2. The app never turns the whole block into a link when the user marked a few words, on the rule in DSG-25704.
  - 3. A user who marks words sees them marked at once, on the rule in DSG-25700.
  - 4. The app never changes a block's own kind through a mark, on the rule in DSG-9200.
  - 5. A block whose own words are marked keeps its own place in the page, on the rule in DSG-21101.
  - 6. The app never counts a mark as a change to the page's own count of words, on the rule in DSG-16104.
  - 7. A user who removes a mark gets the words back as plain text, on the rule in DSG-25701.
- **Data:** the block's own links.
- **API and events:** none.
- **UI:** the page; states: words marked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own links.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Words marked.
  - [ ] Text unchanged.
  - [ ] Whole block not a link.
  - [ ] Kind unchanged.
  - [ ] Mark removable.
- **Test plan:** unit (mark stored), manual script (mark three words in a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own links at commit 37105ab and no rule covers marking words.
- **Arabic and RTL:** The mark follows the page's own direction.

### DSG-25701 A mark whose own page went away

- **Parent / sub-features:** child of DSG-25700, children DSG-25701.1 (the gone), DSG-25701.2 (the user), DSG-25701.3 (limits)
- **What it does:** Shows a marked link as pointing nowhere when its page is gone, and never sends a reader to an error.
- **Rules and edge cases:**
  - 1. A mark whose own page is gone shows as pointing nowhere, on the rule in DSG-25700.
  - 2. The app never sends a reader to an error page through a mark, on the rule in DSG-25704.
  - 3. A user who opens a gone mark sees the words and no page, on the rule in DSG-6600.
  - 4. The app never removes the mark on its own, on the rule in DSG-25701.
  - 5. A user who points the mark at a page that exists again finds it working, on the rule in DSG-25700.
  - 6. The app never counts a gone mark as a broken block, on the rule in DSG-9200.
  - 7. A mark whose own page the user deleted shows the same as one that never existed, on the rule in DSG-25701.
- **Data:** the block's own links.
- **API and events:** none.
- **UI:** the page; states: gone mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own links.
- **Dependencies:** DSG-25700.
- **Acceptance:**
  - [ ] Mark shown as nowhere.
  - [ ] No error page.
  - [ ] Mark kept.
  - [ ] Re-point works.
  - [ ] Block not called broken.
- **Test plan:** unit (gone path), manual script (delete the page a mark points at).
- **Sources:** our design.
- **Baseline:** no rule covers a mark whose page went away at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25702 A mark a guest follows

- **Parent / sub-features:** child of DSG-25700, children DSG-25702.1 (the guest), DSG-25702.2 (the user), DSG-25702.3 (limits)
- **What it does:** Lets a guest follow a mark to a page they may read, and never opens a page the user did not share with them.
- **Rules and edge cases:**
  - 1. A guest follows a mark and reaches a page the user shared, on the rule in DSG-21503.
  - 2. The app never opens a page the user did not share through a mark, on the rule in DSG-25704.
  - 3. A guest who follows a mark to a page they may not read sees the words and no page, on the rule in DSG-25702.
  - 4. The app never tells a guest the name of a page they may not read.
  - 5. A user who prints a page with marks prints the words and no addresses, on the rule in DSG-20104.
  - 6. The app never counts a guest's own follow as a share by the user, on the rule in DSG-21304.
  - 7. A guest link that expired closes every mark with it, on the rule in DSG-18100.
- **Data:** the block's own links.
- **API and events:** none.
- **UI:** the page; states: guest follow.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own links.
- **Dependencies:** DSG-25700.
- **Acceptance:**
  - [ ] Shared page opens.
  - [ ] Unshared does not.
  - [ ] Name hidden.
  - [ ] Print has no addresses.
  - [ ] Expired closes marks.
- **Test plan:** unit (guest path), manual script (follow a mark as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a mark a guest follows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25703 A mark whose own page the user renames

- **Parent / sub-features:** child of DSG-25700, children DSG-25703.1 (the rename), DSG-25703.2 (the user), DSG-25703.3 (limits)
- **What it does:** Keeps a mark pointing at the page it meant after that page is renamed, and never leaves it pointing at the old name.
- **Rules and edge cases:**
  - 1. A mark keeps working after its page is renamed, on the rule in DSG-25200.
  - 2. The app never points a mark at a page by its own name alone, on the rule in DSG-25704.
  - 3. A user who renames a page finds every mark to it still working, on the rule in DSG-25700.
  - 4. The app never rewrites the words the user marked, on the rule in DSG-8700.
  - 5. A mark whose own page is renamed twice keeps working, on the rule in DSG-25201.
  - 6. The app never counts a rename as a change to the block with the mark, on the rule in DSG-4300.
  - 7. A mark to a page the user copied shows the copy's own page, on the rule in DSG-9400.
- **Data:** the block's own links.
- **API and events:** none.
- **UI:** the page; states: renamed target.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own links.
- **Dependencies:** DSG-25700.
- **Acceptance:**
  - [ ] Mark works.
  - [ ] Twice renamed works.
  - [ ] Words untouched.
  - [ ] No block change.
  - [ ] Copy points right.
- **Test plan:** unit (rename path), manual script (rename a page a mark points at).
- **Sources:** our design.
- **Baseline:** no rule covers a mark whose page is renamed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25704 What a mark never changes

- **Parent / sub-features:** child of DSG-25700, children DSG-25704.1 (the limits), DSG-25704.2 (the user), DSG-25704.3 (limits)
- **What it does:** Keeps a mark a link on a few words, and never a change to the block's own text, the page it points at, or the page's own record.
- **Rules and edge cases:**
  - 1. A mark never changes the block's own words, on the rule in DSG-8700.
  - 2. A mark never changes the page it points at, on the rule in DSG-6600.
  - 3. A mark never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A mark never changes the block's own place in the page, on the rule in DSG-21101.
  - 5. A mark never changes what a guest may read, on the rule in DSG-25702.
  - 6. A mark never changes another block's own links, on the rule in DSG-6600.
  - 7. A mark never changes the page's own history beyond the block's own entry, on the rule in DSG-4300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own links.
- **Dependencies:** DSG-25700.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Target untouched.
  - [ ] Count unchanged.
  - [ ] Place kept.
  - [ ] Guests unchanged.
- **Test plan:** unit (no stored change beyond the mark), manual script (mark words and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
