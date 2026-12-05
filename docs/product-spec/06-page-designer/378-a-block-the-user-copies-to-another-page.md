# 06.378 Page designer: a block the user copies to another page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user pastes from another document is DSG-34700, a link from one page to a block on another is DSG-35900, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37800 A block the user copies to another page

- **Parent / sub-features:** child of DSG-34700, children DSG-37800.1 (the copy), DSG-37800.2 (the user), DSG-37800.3 (limits)
- **What it does:** Copies a block from one page to another, and never leaves the two pages tied so an edit on one changes the other.
- **Rules and edge cases:**
  - 1. A user copies a block to another page, on the rule in DSG-34700.
  - 2. The app never ties two pages so an edit on one changes the other, on the rule in DSG-37804.
  - 3. A user who copies sees both pages named, on the rule in DSG-37800.
  - 4. The app never changes the block's own words for the copy, on the rule in DSG-37800.
  - 5. A reader who looks sees the block in its new place, on the rule in DSG-37802.
  - 6. The app never counts the copy as a moved block, on the rule in DSG-37804.
  - 7. A user who copies it twice sees two separate copies, on the rule in DSG-37801.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34700.
- **Acceptance:**
  - [ ] Copy lands.
  - [ ] Nothing tied.
  - [ ] Pages named.
  - [ ] Words kept.
  - [ ] Two copies separate.
- **Test plan:** unit (copy path), manual script (copy a block and edit the copy).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers copying a block between pages.
- **Arabic and RTL:** The copy keeps the block's own direction.

### DSG-37801 A copy that lands on a page the user cannot edit

- **Parent / sub-features:** child of DSG-37800, children DSG-37801.1 (the refusal), DSG-37801.2 (the user), DSG-37801.3 (limits)
- **What it does:** Refuses a copy onto a page the user cannot edit, and never leaves a half copy there.
- **Rules and edge cases:**
  - 1. A page the user cannot edit refuses a copy, on the rule in DSG-34700.
  - 2. The app never leaves a half copy on that page, on the rule in DSG-37804.
  - 3. A user who tries sees the refusal in plain words, on the rule in DSG-37801.
  - 4. The app never changes the block's own words for the refusal, on the rule in DSG-37801.
  - 5. A user who picks another page sees the copy land, on the rule in DSG-37800.
  - 6. The app never counts the refusal as a lost block, on the rule in DSG-37804.
  - 7. A user who gets edit rights later sees the copy work, on the rule in DSG-37801.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: copy refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37800.
- **Acceptance:**
  - [ ] Refusal plain.
  - [ ] Nothing half copied.
  - [ ] Another page works.
  - [ ] Words kept.
  - [ ] Rights later work.
- **Test plan:** unit (refusal path), manual script (copy a block onto a page the user only reads).
- **Sources:** our design.
- **Baseline:** no rule covers a copy onto a page the user cannot edit at commit 37105ab.
- **Arabic and RTL:** The refusal reads in the user's own direction.

### DSG-37802 A copy a reader follows back to the first page

- **Parent / sub-features:** child of DSG-37800, children DSG-37802.1 (the link), DSG-37802.2 (the reader), DSG-37802.3 (limits)
- **What it does:** Tells a reader where a copied block came from, and never sends them to a page they may not open.
- **Rules and edge cases:**
  - 1. A reader sees where a copied block came from, on the rule in DSG-35900.
  - 2. The app never sends a reader to a page they may not open, on the rule in DSG-37804.
  - 3. A reader who follows it sees the first page, on the rule in DSG-37802.
  - 4. The app never changes the copy's own words for the link, on the rule in DSG-37802.
  - 5. A reader who stays sees the copy as before, on the rule in DSG-37800.
  - 6. The app never counts the link as a second copy, on the rule in DSG-37804.
  - 7. A user who removes the link sees the copy stand alone, on the rule in DSG-37802.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: copy with a source.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37800.
- **Acceptance:**
  - [ ] Source named.
  - [ ] Nothing into private pages.
  - [ ] Following works.
  - [ ] Words kept.
  - [ ] Removing the link works.
- **Test plan:** unit (link path), manual script (follow a copy's source as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader following a copy back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37803 A copy the user wants to keep in step after all

- **Parent / sub-features:** child of DSG-37800, children DSG-37803.1 (the step), DSG-37803.2 (the user), DSG-37803.3 (limits)
- **What it does:** Lets a user tie a copy to its first block on purpose, and never ties one without the user asking.
- **Rules and edge cases:**
  - 1. A user ties a copy to its first block on purpose, on the rule in DSG-34700.
  - 2. The app never ties a copy without the user asking, on the rule in DSG-37804.
  - 3. A user who ties one sees which pages are tied, on the rule in DSG-37803.
  - 4. The app never changes either block's own words for the tie, on the rule in DSG-37803.
  - 5. A reader who looks sees the same words on both pages, on the rule in DSG-37800.
  - 6. The app never counts the tie as a moved block, on the rule in DSG-37804.
  - 7. A user who unties it sees the copy stand alone again, on the rule in DSG-37803.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: tied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37800.
- **Acceptance:**
  - [ ] Tie works.
  - [ ] Nothing tied silently.
  - [ ] Pages listed.
  - [ ] Words kept.
  - [ ] Untying works.
- **Test plan:** unit (tie path), manual script (tie a copy and edit the first block).
- **Sources:** our design.
- **Baseline:** no rule covers tying a copy to its first block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37804 What a copy never changes

- **Parent / sub-features:** child of DSG-37800, children DSG-37804.1 (the limits), DSG-37804.2 (the user), DSG-37804.3 (limits)
- **What it does:** Keeps a copy a block of its own on the new page, and never a change to the first page, its sharing or its blocks.
- **Rules and edge cases:**
  - 1. A copy never changes the first page's own blocks, on the rule in DSG-37804.
  - 2. A copy never changes the first page's own words, on the rule in DSG-37804.
  - 3. A copy never changes who can open the first page, on the rule in DSG-37804.
  - 4. A copy never changes the new page's own other blocks, on the rule in DSG-37804.
  - 5. A copy never changes the first page's own kept versions, on the rule in DSG-35300.
  - 6. A copy never changes what a reader's own search finds, on the rule in DSG-37804.
  - 7. A copy never changes the page's own tokens, on the rule in DSG-28200.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37800.
- **Acceptance:**
  - [ ] First page kept.
  - [ ] Access kept.
  - [ ] New page blocks kept.
  - [ ] Versions kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (copy a block and compare the first page).
- **Sources:** our design.
- **Baseline:** no rule covers what a copy never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
