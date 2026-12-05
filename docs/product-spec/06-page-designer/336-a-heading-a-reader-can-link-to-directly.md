# 06.336 Page designer: a heading a reader can link to directly

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that takes a reader somewhere is DSG-6600, the page's own outline is DSG-14500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33600 A heading a reader can link to directly

- **Parent / sub-features:** child of DSG-6600, children DSG-33600.1 (the link), DSG-33600.2 (the reader), DSG-33600.3 (limits)
- **What it does:** Gives each heading of the page its own address a reader can send, and never changes the page's own order to make one.
- **Rules and edge cases:**
  - 1. A reader sends a link to one heading of the page, on the rule in DSG-6600.
  - 2. The app never changes the page's own order for a heading's address, on the rule in DSG-33604.
  - 3. A reader who opens the link lands at that heading, on the rule in DSG-33600.
  - 4. The app never changes the heading's own words for an address, on the rule in DSG-33600.
  - 5. A user who reads the page as a reader sees the same heading land, on the rule in DSG-33602.
  - 6. The app never counts a heading link as a new page, on the rule in DSG-33604.
  - 7. A user who renames the heading sees the old link open the page's top, on the rule in DSG-33601.
- **Data:** the page's own headings.
- **API and events:** none.
- **UI:** the page; states: heading linked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own headings.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Heading has an address.
  - [ ] Order kept.
  - [ ] Lands at the heading.
  - [ ] Words kept.
  - [ ] Old link after a rename.
- **Test plan:** unit (heading link path), manual script (send a heading link and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own headings at commit 37105ab and no rule covers a heading a reader can link to.
- **Arabic and RTL:** The heading's own address keeps the page's direction.

### DSG-33601 A heading the user renames

- **Parent / sub-features:** child of DSG-33600, children DSG-33601.1 (the rename), DSG-33601.2 (the reader), DSG-33601.3 (limits)
- **What it does:** Keeps the heading's own address when the user renames it, and never breaks a link a reader already sent.
- **Rules and edge cases:**
  - 1. A renamed heading keeps the address it had, on the rule in DSG-6600.
  - 2. The app never breaks a link a reader already sent, on the rule in DSG-33604.
  - 3. A user who renames it sees one plain line that old links still land there, on the rule in DSG-33601.
  - 4. The app never changes the heading's own new words for the address, on the rule in DSG-33601.
  - 5. A reader who opens an old link lands at the heading's new words, on the rule in DSG-33600.
  - 6. The app never counts a rename as a new heading, on the rule in DSG-33604.
  - 7. A user who deletes the heading sees old links open the page's top, on the rule in DSG-33601.
- **Data:** the page's own headings.
- **API and events:** none.
- **UI:** the page; states: renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own headings.
- **Dependencies:** DSG-33600.
- **Acceptance:**
  - [ ] Address kept.
  - [ ] Old links work.
  - [ ] Line shown.
  - [ ] New words used.
  - [ ] Delete falls back.
- **Test plan:** unit (rename path), manual script (rename a heading and open its old link).
- **Sources:** our design.
- **Baseline:** no rule covers renaming a heading that has its own address at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33602 Two headings with the same words

- **Parent / sub-features:** child of DSG-33600, children DSG-33602.1 (the pair), DSG-33602.2 (the reader), DSG-33602.3 (limits)
- **What it does:** Gives two headings with the same words different addresses, and never sends both links to one heading.
- **Rules and edge cases:**
  - 1. Two headings with the same words get different addresses, on the rule in DSG-6600.
  - 2. The app never sends both links to the first heading, on the rule in DSG-33604.
  - 3. A reader who opens the second link lands at the second heading, on the rule in DSG-33602.
  - 4. The app never changes either heading's own words to keep them apart, on the rule in DSG-33602.
  - 5. A user who looks sees each heading's own address, on the rule in DSG-33600.
  - 6. The app never counts two headings as one, on the rule in DSG-33604.
  - 7. A user who deletes one sees the other's own link still work, on the rule in DSG-33602.
- **Data:** the page's own headings.
- **API and events:** none.
- **UI:** the page; states: two same headings.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own headings.
- **Dependencies:** DSG-33600.
- **Acceptance:**
  - [ ] Different addresses.
  - [ ] Each lands right.
  - [ ] Words kept.
  - [ ] Each shown.
  - [ ] Other link survives.
- **Test plan:** unit (pair path), manual script (two headings with the same words and both links).
- **Sources:** our design.
- **Baseline:** no rule covers two headings with the same words at commit 37105ab.
- **Arabic and RTL:** Direction follows each heading's own text.

### DSG-33603 A heading a reader cannot reach by link

- **Parent / sub-features:** child of DSG-33600, children DSG-33603.1 (the hidden heading), DSG-33603.2 (the reader), DSG-33603.3 (limits)
- **What it does:** Refuses a link to a heading inside a block the user hid from readers, and never shows that block to land on it.
- **Rules and edge cases:**
  - 1. A link to a heading in a hidden block opens the page's top, on the rule in DSG-6600.
  - 2. The app never shows a hidden block to land on a heading, on the rule in DSG-33604.
  - 3. A reader who opens it sees one plain line that the heading is not for them, on the rule in DSG-33603.
  - 4. The app never changes the hidden block's own words for a link, on the rule in DSG-33603.
  - 5. A user who reads the page as a reader sees the same refusal, on the rule in DSG-33600.
  - 6. The app never counts a refused link as a broken page, on the rule in DSG-33604.
  - 7. A user who shows the block again sees the link work, on the rule in DSG-33603.
- **Data:** the page's own headings.
- **API and events:** none.
- **UI:** the page; states: hidden heading.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own headings.
- **Dependencies:** DSG-33600.
- **Acceptance:**
  - [ ] Lands at the top.
  - [ ] Nothing hidden shown.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Works when shown again.
- **Test plan:** unit (hidden path), manual script (link to a heading inside a hidden block).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a heading a reader cannot reach at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-33604 What a heading link never changes

- **Parent / sub-features:** child of DSG-33600, children DSG-33604.1 (the limits), DSG-33604.2 (the reader), DSG-33604.3 (limits)
- **What it does:** Keeps a heading link a way to land somewhere in the page, and never a change to the page, its outline or its readers.
- **Rules and edge cases:**
  - 1. A heading link never changes the page's own order, on the rule in DSG-33604.
  - 2. A heading link never changes the page's own outline, on the rule in DSG-14500.
  - 3. A heading link never changes a heading's own words, on the rule in DSG-33604.
  - 4. A heading link never changes who can read the page, on the rule in DSG-33604.
  - 5. A heading link never changes what a search finds in the page, on the rule in DSG-27900.
  - 6. A heading link never changes a reader's own notes or ticks, on the rule in DSG-33604.
  - 7. A heading link never changes what the app stores about a reader, on the rule in DSG-33604.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any heading link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own headings.
- **Dependencies:** DSG-33600.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Outline kept.
  - [ ] Words kept.
  - [ ] Readers kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (open several heading links and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a heading link never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
