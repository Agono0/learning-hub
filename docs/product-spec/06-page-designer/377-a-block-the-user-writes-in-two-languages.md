# 06.377 Page designer: a block the user writes in two languages

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page a reader hears with a screen reader is DSG-35800, a block the user pastes from another document is DSG-34700, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37700 A block the user writes in two languages

- **Parent / sub-features:** child of DSG-35800, children DSG-37700.1 (the pair), DSG-37700.2 (the user), DSG-37700.3 (limits)
- **What it does:** Shows a block in two languages a reader can switch between, and never shows both at once to someone who wants one.
- **Rules and edge cases:**
  - 1. A user writes a block in two languages, on the rule in DSG-35800.
  - 2. The app never shows both at once to a reader who wants one, on the rule in DSG-37704.
  - 3. A user who writes one sees both versions side by side, on the rule in DSG-37700.
  - 4. The app never changes either version's own words, on the rule in DSG-37700.
  - 5. A reader who picks a language sees that version alone, on the rule in DSG-37702.
  - 6. The app never counts the second language as a second page, on the rule in DSG-37704.
  - 7. A user who adds a third sees all three named, on the rule in DSG-37701.
- **Data:** the block's own text in each language.
- **API and events:** none.
- **UI:** the block editor; states: two languages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35800.
- **Acceptance:**
  - [ ] Two versions.
  - [ ] One at a time.
  - [ ] Side by side for the user.
  - [ ] Words kept.
  - [ ] Third language works.
- **Test plan:** unit (pair path), manual script (write a block in two languages and switch).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block in two languages.
- **Arabic and RTL:** Each version reads in its own direction, and the pair swaps sides for a right to left reader.

### DSG-37701 A second language the user has not written yet

- **Parent / sub-features:** child of DSG-37700, children DSG-37701.1 (the gap), DSG-37701.2 (the user), DSG-37701.3 (limits)
- **What it does:** Says plainly which blocks have no second language, and never shows a reader a blank version.
- **Rules and edge cases:**
  - 1. A block with no second language says so plainly, on the rule in DSG-35800.
  - 2. The app never shows a reader a blank version, on the rule in DSG-37704.
  - 3. A user who looks sees the gaps listed, on the rule in DSG-37701.
  - 4. The app never changes the written version for the gap, on the rule in DSG-37701.
  - 5. A reader who picks the missing language sees the written one with a plain mark, on the rule in DSG-37700.
  - 6. The app never counts the gap as a fault in the reader, on the rule in DSG-37704.
  - 7. A user who fills a gap sees it leave the list, on the rule in DSG-37701.
- **Data:** the block's own text in each language.
- **API and events:** none.
- **UI:** the block editor; states: gap listed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37700.
- **Acceptance:**
  - [ ] Gaps listed.
  - [ ] No blank version.
  - [ ] Written one shown with a mark.
  - [ ] Words kept.
  - [ ] Filling works.
- **Test plan:** unit (gap path), manual script (open a two language page with one gap).
- **Sources:** our design.
- **Baseline:** no rule covers a second language not written yet at commit 37105ab.
- **Arabic and RTL:** The mark reads in the reader's own language.

### DSG-37702 A block whose two languages disagree in length

- **Parent / sub-features:** child of DSG-37700, children DSG-37702.1 (the length), DSG-37702.2 (the user), DSG-37702.3 (limits)
- **What it does:** Lets a block grow for the longer language, and never cuts either version to match the other.
- **Rules and edge cases:**
  - 1. A block grows for the longer language, on the rule in DSG-35800.
  - 2. The app never cuts a version to match the other's length, on the rule in DSG-37704.
  - 3. A user who writes both sees which is longer, on the rule in DSG-37702.
  - 4. The app never changes either version's own words for the length, on the rule in DSG-37702.
  - 5. A reader who reads the longer one sees all of it, on the rule in DSG-37700.
  - 6. The app never counts the longer one as a broken layout, on the rule in DSG-37704.
  - 7. A user who shortens one sees the block settle, on the rule in DSG-37702.
- **Data:** the block's own text in each language.
- **API and events:** none.
- **UI:** the page; states: longer version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37700.
- **Acceptance:**
  - [ ] Block grows.
  - [ ] Nothing cut.
  - [ ] Longer one named.
  - [ ] Words kept.
  - [ ] Settling works.
- **Test plan:** unit (length path), manual script (write a short English and a long Arabic block).
- **Sources:** our design.
- **Baseline:** no rule covers two languages that disagree in length at commit 37105ab.
- **Arabic and RTL:** The longer version keeps its own direction and never overlaps the other.

### DSG-37703 A reader who prints a two language page

- **Parent / sub-features:** child of DSG-37700, children DSG-37703.1 (the print), DSG-37703.2 (the reader), DSG-37703.3 (limits)
- **What it does:** Prints the language the reader picked, and never prints both versions on one sheet by surprise.
- **Rules and edge cases:**
  - 1. A printed page carries the language the reader picked, on the rule in DSG-35800.
  - 2. The app never prints both versions on one sheet by surprise, on the rule in DSG-37704.
  - 3. A reader who prints sees which language goes, on the rule in DSG-37703.
  - 4. The app never changes the picked version's own words for the sheet, on the rule in DSG-37703.
  - 5. A reader who reads the sheet sees one language throughout, on the rule in DSG-37700.
  - 6. The app never counts the sheet as two pages, on the rule in DSG-37704.
  - 7. A reader who picks both sees a plain setting for it, on the rule in DSG-37703.
- **Data:** the block's own text in each language.
- **API and events:** none.
- **UI:** the print preview; states: one language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37700.
- **Acceptance:**
  - [ ] Picked language prints.
  - [ ] Nothing doubled.
  - [ ] Language named.
  - [ ] Words kept.
  - [ ] Both setting offered.
- **Test plan:** unit (print path), manual script (print a two language page in each).
- **Sources:** our design.
- **Baseline:** no rule covers printing a two language page at commit 37105ab.
- **Arabic and RTL:** The sheet runs in the picked language's own direction.

### DSG-37704 What a second language never changes

- **Parent / sub-features:** child of DSG-37700, children DSG-37704.1 (the limits), DSG-37704.2 (the reader), DSG-37704.3 (limits)
- **What it does:** Keeps a second language another version of the same block, and never a change to the first, the page or a reader's own choice.
- **Rules and edge cases:**
  - 1. A second language never changes the first version's own words, on the rule in DSG-37704.
  - 2. A second language never changes the page's own block order, on the rule in DSG-37704.
  - 3. A second language never changes another block's own text, on the rule in DSG-37704.
  - 4. A second language never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A second language never changes another reader's own choice, on the rule in DSG-37704.
  - 6. A second language never changes what a reader's own search finds, on the rule in DSG-37704.
  - 7. A second language never changes the page's own name, on the rule in DSG-37704.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any second language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37700.
- **Acceptance:**
  - [ ] First version kept.
  - [ ] Order kept.
  - [ ] Other blocks kept.
  - [ ] Reader choices kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (add a language and compare the first version).
- **Sources:** our design.
- **Baseline:** no rule covers what a second language never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
