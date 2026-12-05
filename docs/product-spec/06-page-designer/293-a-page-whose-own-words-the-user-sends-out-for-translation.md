# 06.293 Page designer: a page whose own words the user sends out for translation

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block whose words the user keeps in two languages is DSG-26400, a page handed to a reviewer who cannot edit is DSG-25400, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29300 A page whose own words the user sends out for translation

- **Parent / sub-features:** child of DSG-26400, children DSG-29300.1 (the send), DSG-29300.2 (the reader), DSG-29300.3 (limits)
- **What it does:** Sends a page's own words out for translation as a file, and never sends the page's own pictures or its reader list with them.
- **Rules and edge cases:**
  - 1. A translation send carries the page's own words and nothing else, on the rule in DSG-26400.
  - 2. The app never sends a page's own pictures with a translation file, on the rule in DSG-29304.
  - 3. A user who sends a page sees the file's own blocks named in order, on the rule in DSG-29300.
  - 4. The app never sends a page's own guest list or comments, on the rule in DSG-29304.
  - 5. A translator who works on the file sees one block after another, on the rule in DSG-29300.
  - 6. The app never counts a translation send as sharing the page, on the rule in DSG-29304.
  - 7. A user who sends the same page twice sees two files named apart, on the rule in DSG-29301.
- **Data:** the page's own words and the translation file.
- **API and events:** none.
- **UI:** the page; states: sent for translation.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-26400.
- **Acceptance:**
  - [ ] Words only.
  - [ ] No pictures sent.
  - [ ] Blocks in order.
  - [ ] No guest list sent.
  - [ ] Two sends named apart.
- **Test plan:** unit (send path), manual script (send a page with pictures for translation and read the file).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own data at commit 37105ab and no rule covers sending its words out for translation.
- **Arabic and RTL:** The file's own text keeps each block's direction, whatever the target language is.

### DSG-29301 A translation the user brings back

- **Parent / sub-features:** child of DSG-29300, children DSG-29301.1 (the return), DSG-29301.2 (the reader), DSG-29301.3 (limits)
- **What it does:** Puts a translated file back into the page's own blocks, and never overwrites a block the user changed while it was out.
- **Rules and edge cases:**
  - 1. A returned file fills the block each stretch came from, on the rule in DSG-29300.
  - 2. The app never overwrites a block the user changed while the file was out, on the rule in DSG-29304.
  - 3. A user who brings a file back sees which blocks changed on both sides, on the rule in DSG-29301.
  - 4. The app never fills a block the translator left empty, on the rule in DSG-29301.
  - 5. A reader sees the page in the language they picked, on the rule in DSG-26400.
  - 6. The app never counts a returned file as a new page, on the rule in DSG-29304.
  - 7. A user who brings a file back twice sees the second one named apart, on the rule in DSG-29300.
- **Data:** the page's own words and the translation file.
- **API and events:** none.
- **UI:** the page; states: translation returned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29300.
- **Acceptance:**
  - [ ] Each stretch fills its block.
  - [ ] Nothing overwritten.
  - [ ] Conflicts shown.
  - [ ] Empty stretches skipped.
  - [ ] Page kept.
- **Test plan:** unit (return path), manual script (edit a block while its translation is out, then bring it back).
- **Sources:** our design.
- **Baseline:** no rule covers a translation the user brings back at commit 37105ab.
- **Arabic and RTL:** Each filled block keeps the translated text's own direction.

### DSG-29302 A block the user adds while a translation is out

- **Parent / sub-features:** child of DSG-29300, children DSG-29302.1 (the new block), DSG-29302.2 (the reader), DSG-29302.3 (limits)
- **What it does:** Leaves a block the user added after sending untranslated, and never fills it with the nearest stretch from the file.
- **Rules and edge cases:**
  - 1. A block added after the send stays as the user wrote it, on the rule in DSG-29300.
  - 2. The app never fills a new block from the translation file, on the rule in DSG-29304.
  - 3. A user who sees the block untranslated can send it in a second file, on the rule in DSG-29302.
  - 4. The app never counts a new block as a missing translation, on the rule in DSG-29302.
  - 5. A reader in the target language sees the new block in the original words, on the rule in DSG-26400.
  - 6. The app never hides a block because it has no translation, on the rule in DSG-29304.
  - 7. A user who sends the second file sees the page whole in both languages, on the rule in DSG-29300.
- **Data:** the page's own words and the translation files.
- **API and events:** none.
- **UI:** the page; states: block added after the send.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29300.
- **Acceptance:**
  - [ ] New block as written.
  - [ ] Nothing filled in.
  - [ ] Second file possible.
  - [ ] Block shown, not hidden.
  - [ ] Page whole after the second file.
- **Test plan:** unit (new block path), manual script (add a block while a translation is out and bring the file back).
- **Sources:** our design.
- **Baseline:** no rule covers a block added while a translation is out at commit 37105ab.
- **Arabic and RTL:** The new block keeps its own direction.

### DSG-29303 A translation file that does not match the page

- **Parent / sub-features:** child of DSG-29300, children DSG-29303.1 (the mismatch), DSG-29303.2 (the reader), DSG-29303.3 (limits)
- **What it does:** Refuses a file that came from another page or an older version, and never fills blocks with words meant for a different page.
- **Rules and edge cases:**
  - 1. A file from another page is refused in one plain line, on the rule in DSG-29300.
  - 2. The app never fills blocks with words meant for another page, on the rule in DSG-29304.
  - 3. A user who sees the refusal can send the page again and get a fresh file, on the rule in DSG-29303.
  - 4. The app never half fills a page from a file that does not match, on the rule in DSG-29303.
  - 5. A reader sees the page unchanged after a refused file, on the rule in DSG-26400.
  - 6. The app never counts a refused file as a returned translation, on the rule in DSG-29304.
  - 7. A user who brings a matching file back sees it fill as any other, on the rule in DSG-29300.
- **Data:** the page's own words and the translation file.
- **API and events:** none.
- **UI:** the page; states: file refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29300.
- **Acceptance:**
  - [ ] Refused in one line.
  - [ ] No words from another page.
  - [ ] Fresh file offered.
  - [ ] Nothing half filled.
  - [ ] Page unchanged.
- **Test plan:** unit (mismatch path), manual script (bring back a file from another page).
- **Sources:** our design.
- **Baseline:** no rule covers a translation file that does not match the page at commit 37105ab.
- **Arabic and RTL:** The refusal line reads in the user's own direction.

### DSG-29304 What a translation send never carries

- **Parent / sub-features:** child of DSG-29300, children DSG-29304.1 (the limits), DSG-29304.2 (the reader), DSG-29304.3 (limits)
- **What it does:** Keeps a translation file a copy of the page's own words, and never a copy of the page or of who reads it.
- **Rules and edge cases:**
  - 1. A translation send never carries a page's own pictures or files, on the rule in DSG-6400.
  - 2. A translation send never carries the page's own guest list, on the rule in DSG-26800.
  - 3. A translation send never carries a block the user hid from the page, on the rule in DSG-14100.
  - 4. A translation send never carries the user's own notes on blocks, on the rule in DSG-4400.
  - 5. A translation send never carries another page's own words, on the rule in DSG-29304.
  - 6. A translation send never changes the page's own blocks, on the rule in DSG-3400.
  - 7. A translation send never changes what a search finds in the page, on the rule in DSG-27900.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any send.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29300.
- **Acceptance:**
  - [ ] No pictures.
  - [ ] No guest list.
  - [ ] No hidden blocks.
  - [ ] No notes.
  - [ ] Page kept.
- **Test plan:** unit (no extra data in the file), manual script (send a page with guests, notes and hidden blocks and read the file).
- **Sources:** our design.
- **Baseline:** no rule covers what a translation send never carries at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.
