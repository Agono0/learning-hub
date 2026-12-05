# 06.290 Page designer: a block whose own picture the user describes in words

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A caption under a picture is DSG-15500, a page the user hears read aloud is DSG-26900, and reading order lives in `packages/core/src/a11y.ts`.

### DSG-29000 A block whose own picture the user describes in words

- **Parent / sub-features:** child of DSG-15500, children DSG-29000.1 (the description), DSG-29000.2 (the reader), DSG-29000.3 (limits)
- **What it does:** Lets a user write words that stand in for a picture, and never lets a picture go into a page without asking for them.
- **Rules and edge cases:**
  - 1. A picture asks the user for a description when it is added, on the rule in DSG-15500.
  - 2. The app never reads a picture's own file name out as its description, on the rule in DSG-29004.
  - 3. A reader who cannot see the picture hears the user's own words in its place, on the rule in `packages/core/src/a11y.ts`.
  - 4. The app never reads a description that only repeats the page's own title, on the rule in DSG-29004.
  - 5. A user who writes a description sees it under the picture in the editor only, on the rule in DSG-29000.
  - 6. The app never shows a description to a reader who can see the picture, on the rule in DSG-29002.
  - 7. A user who replaces the picture sees the old description kept until they change it, on the rule in DSG-26200.
- **Data:** the picture and its description.
- **API and events:** none.
- **UI:** the block editor; states: description written.
- **Repo placement:** `packages/core/src/a11y.ts` for the picture's own description.
- **Dependencies:** DSG-15500.
- **Acceptance:**
  - [ ] Asked on adding a picture.
  - [ ] No file name read out.
  - [ ] Words read in place.
  - [ ] Editor shows the description.
  - [ ] Kept on replacing the picture.
- **Test plan:** unit (description path), manual script (add a picture and read the page with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds reading order at commit 37105ab and no rule covers a picture described in words.
- **Arabic and RTL:** A description reads in the user's own direction, whatever the picture shows.

### DSG-29001 A picture the user adds without a description

- **Parent / sub-features:** child of DSG-29000, children DSG-29001.1 (the empty description), DSG-29001.2 (the reader), DSG-29001.3 (limits)
- **What it does:** Saves a page with a picture that has no description, and never reads the reader an empty gap where the picture sits.
- **Rules and edge cases:**
  - 1. A picture with no description saves with the rest of the page, on the rule in DSG-29000.
  - 2. The app never reads a reader an empty gap for a picture, on the rule in DSG-29004.
  - 3. A reader who cannot see the picture hears the page's own words skip it plainly, on the rule in `packages/core/src/a11y.ts`.
  - 4. The app never blocks a save for a missing description, on the rule in DSG-29001.
  - 5. A user who edits the page later sees which pictures have no description, on the rule in DSG-29001.
  - 6. The app never fills a description in for the user, on the rule in DSG-29004.
  - 7. A user who writes one sees the page read with it at once, on the rule in DSG-29000.
- **Data:** the picture and its description.
- **API and events:** none.
- **UI:** the block editor; states: no description.
- **Repo placement:** `packages/core/src/a11y.ts` for the picture's own description.
- **Dependencies:** DSG-29000.
- **Acceptance:**
  - [ ] Page saves.
  - [ ] No empty gap read.
  - [ ] Nothing blocks the save.
  - [ ] Missing ones listed.
  - [ ] Nothing filled in.
- **Test plan:** unit (empty path), manual script (add a picture with no description and read the page aloud).
- **Sources:** our design.
- **Baseline:** no rule covers a picture added without a description at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own text.

### DSG-29002 A description longer than a reader will hear

- **Parent / sub-features:** child of DSG-29000, children DSG-29002.1 (the long description), DSG-29002.2 (the reader), DSG-29002.3 (limits)
- **What it does:** Keeps a long description whole for the reader who asks for it, and never cuts it to a short line on its own.
- **Rules and edge cases:**
  - 1. A long description is kept whole, on the rule in DSG-29000.
  - 2. The app never cuts a description to fit a short space, on the rule in DSG-29004.
  - 3. A reader who hears it can ask for the rest of a long one, on the rule in DSG-29002.
  - 4. The app never reads a description twice in one pass, on the rule in DSG-29002.
  - 5. A user who writes a very long description sees a plain hint about its length, on the rule in DSG-29000.
  - 6. The app never shortens the user's own words, on the rule in DSG-29004.
  - 7. A reader who reads the page with their eyes sees no description at all, on the rule in DSG-29000.
- **Data:** the picture and its description.
- **API and events:** none.
- **UI:** the block editor; states: long description.
- **Repo placement:** `packages/core/src/a11y.ts` for the picture's own description.
- **Dependencies:** DSG-29000.
- **Acceptance:**
  - [ ] Whole description kept.
  - [ ] Nothing cut.
  - [ ] Rest on asking.
  - [ ] Read once.
  - [ ] Nothing hidden from the user's own words.
- **Test plan:** unit (long path), manual script (write a two hundred word description and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers a description longer than a reader will hear at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own text.

### DSG-29003 A description the user copies from another page

- **Parent / sub-features:** child of DSG-29000, children DSG-29003.1 (the copy), DSG-29003.2 (the reader), DSG-29003.3 (limits)
- **What it does:** Copies a picture with its description when a user copies a block, and never carries a description that belonged to a different picture.
- **Rules and edge cases:**
  - 1. A copied block brings its picture's own description with it, on the rule in DSG-8100.
  - 2. The app never keeps an old description when the user swaps the picture, on the rule in DSG-29004.
  - 3. A user who copies a block sees the description in the copy, on the rule in DSG-29003.
  - 4. The app never shares one description between two pictures, on the rule in DSG-29003.
  - 5. A reader who hears the copied picture hears the right words, on the rule in `packages/core/src/a11y.ts`.
  - 6. The app never counts a copied description as a new one, on the rule in DSG-29004.
  - 7. A user who edits the copy leaves the original description as it was, on the rule in DSG-29000.
- **Data:** the picture and its description.
- **API and events:** none.
- **UI:** the block editor; states: copied block.
- **Repo placement:** `packages/core/src/a11y.ts` for the picture's own description.
- **Dependencies:** DSG-29000.
- **Acceptance:**
  - [ ] Description copied.
  - [ ] Nothing stale on a swap.
  - [ ] Copy editable.
  - [ ] Not shared between pictures.
  - [ ] Original kept.
- **Test plan:** unit (copy path), manual script (copy a picture block and edit the copy's description).
- **Sources:** our design.
- **Baseline:** no rule covers a description copied with a block at commit 37105ab.
- **Arabic and RTL:** Direction follows each description's own text.

### DSG-29004 What a description never changes

- **Parent / sub-features:** child of DSG-29000, children DSG-29004.1 (the limits), DSG-29004.2 (the reader), DSG-29004.3 (limits)
- **What it does:** Keeps a description words for a reader who cannot see, and never a caption, a title, or something a search reads.
- **Rules and edge cases:**
  - 1. A description never shows as a caption under the picture, on the rule in DSG-15500.
  - 2. A description never changes the picture's own file or crop, on the rule in DSG-6400.
  - 3. A description never changes what a search finds in the page, on the rule in DSG-27900.
  - 4. A description never changes the page's own title or outline, on the rule in DSG-14500.
  - 5. A description never changes the reading order of the page, on the rule in `packages/core/src/a11y.ts`.
  - 6. A description never changes another block's own words, on the rule in DSG-29004.
  - 7. A description never changes what a printed copy shows, on the rule in DSG-24300.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any description.
- **Repo placement:** `packages/core/src/a11y.ts` for the picture's own description.
- **Dependencies:** DSG-29000.
- **Acceptance:**
  - [ ] Not a caption.
  - [ ] Picture kept.
  - [ ] Search unchanged.
  - [ ] Outline unchanged.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change beyond the description), manual script (add a description and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a description never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own text.
