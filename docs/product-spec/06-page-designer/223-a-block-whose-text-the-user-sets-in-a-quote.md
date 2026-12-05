# 06.223 Page designer: a block whose text the user sets in a quote

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own indent is DSG-21400, a block of code is DSG-14400, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-22300 A block whose text the user sets in a quote

- **Parent / sub-features:** child of DSG-21400, children DSG-22300.1 (the quote), DSG-22300.2 (the reader), DSG-22300.3 (limits)
- **What it does:** Sets words the user is quoting apart from their own, and never lets the quote read as the page's own words.
- **Rules and edge cases:**
  - 1. A quote is set in from the page's edge with a mark beside it and the app never shows it as the page's own text.
  - 2. The app never stores the quote as spaces or as a character in the block's own text, and keeps it as the block's own kind.
  - 3. The app never adds quotation marks the user did not type.
  - 4. A quote keeps the words exactly as the user pasted them and the app never corrects them, on the rule in DSG-14403.
  - 5. The app never lets a quote's own mark appear inside another quote as a second mark.
  - 6. A quote the user turns back into ordinary text keeps its own words, on the rule in DSG-22304.
  - 7. The app never counts a quote's own mark in the block's own count of words, on the rule in DSG-16100.
- **Data:** the block's own kind.
- **API and events:** none.
- **UI:** the page; states: text, quote.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's kind; `apps/web/app/globals.css` for the mark.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] Set in with a mark.
  - [ ] Stored as a kind.
  - [ ] No added marks.
  - [ ] Words untouched.
  - [ ] Count unchanged.
- **Test plan:** unit (quote kind), manual script (set a paragraph as a quote and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's kind at commit 37105ab and no rule covers a quote.
- **Arabic and RTL:** The mark sits on the edge the page's direction begins at.

### DSG-22301 A quote with the name of who said it

- **Parent / sub-features:** child of DSG-22300, children DSG-22301.1 (the name), DSG-22301.2 (the reader), DSG-22301.3 (limits)
- **What it does:** Lets a user put a name under a quote, and never lets the name read as part of the quoted words.
- **Rules and edge cases:**
  - 1. A name under a quote is set apart from it and the app never puts it inside the quote's own words.
  - 2. The app never treats the name as a link unless the user makes one, on the rule in DSG-6600.
  - 3. A quote with no name shows no empty line where a name would go.
  - 4. The app never adds a name from the page's own owner.
  - 5. A name the user types in another script keeps its own direction inside the page, on the rule in DSG-22300.
  - 6. The app never counts the name in the quote's own count of words.
  - 7. A reader who copies the quote copies the words and the name as the page shows them.
- **Data:** the block's own name line.
- **API and events:** none.
- **UI:** the page; states: with a name, without.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's name line.
- **Dependencies:** DSG-22300.
- **Acceptance:**
  - [ ] Name set apart.
  - [ ] Not a link unasked.
  - [ ] No empty line.
  - [ ] Script kept.
  - [ ] Copy whole.
- **Test plan:** unit (name line), manual script (add a name under a quote and copy the block).
- **Sources:** our design.
- **Baseline:** no rule covers a name under a quote at commit 37105ab.
- **Arabic and RTL:** The name keeps its own script and direction.

### DSG-22302 A quote inside a list item

- **Parent / sub-features:** child of DSG-22300, children DSG-22302.1 (the list), DSG-22302.2 (the reader), DSG-22302.3 (limits)
- **What it does:** Keeps a quote inside a list item under that item, and never lets it break the list's own numbering.
- **Rules and edge cases:**
  - 1. A quote inside a list item stays under it and the app never lets it fall out of the list, on the rule in DSG-21401.
  - 2. The app never gives the quote its own number in the list.
  - 3. A list item the user removes takes its quote with it.
  - 4. The app never lets a quote's own mark cover the list's own marker.
  - 5. A quote inside an item the user indents moves with the item, on the rule in DSG-21400.
  - 6. The app never shows a quote inside a list item as a separate block in the page's outline, on the rule in DSG-14500.
  - 7. The app never counts a quote's own words as the item's own words, on the rule in DSG-16100.
- **Data:** the block's own kind and the item it sits under.
- **API and events:** none.
- **UI:** the page; states: quote in a list.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block and the list.
- **Dependencies:** DSG-22300.
- **Acceptance:**
  - [ ] Stays under the item.
  - [ ] No own number.
  - [ ] Removed with the item.
  - [ ] Marker visible.
  - [ ] Outline unchanged.
- **Test plan:** unit (quote in a list), manual script (put a quote in a list item and reorder the list).
- **Sources:** our design.
- **Baseline:** no rule covers a quote inside a list item at commit 37105ab.
- **Arabic and RTL:** The quote and the list's own markers sit on the same side.

### DSG-22303 A quote in a printout

- **Parent / sub-features:** child of DSG-22300, children DSG-22303.1 (the printout), DSG-22303.2 (the reader), DSG-22303.3 (limits)
- **What it does:** Prints a quote with its mark and its name, and never prints it as ordinary text.
- **Rules and edge cases:**
  - 1. A printed page shows the quote's own mark and the app never drops it, on the rule in DSG-20104.
  - 2. The app never prints a quote's mark heavier than the page's own text.
  - 3. A quote that spans two printed pages keeps its mark on both.
  - 4. The app never prints a name under a quote at the quote's own size, on the rule in DSG-22301.
  - 5. A page printed on another paper size keeps the quote's own indent, on the rule in DSG-17700.
  - 6. The app never prints the quote's own kind as a word on the sheet.
  - 7. The app never prints a quote the reader turned into ordinary text as a quote, on the rule in DSG-22304.
- **Data:** the block's own kind.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-22300.
- **Acceptance:**
  - [ ] Mark printed.
  - [ ] Weight kept.
  - [ ] Both pages marked.
  - [ ] Name smaller.
  - [ ] No kind printed.
- **Test plan:** unit (print a quote), manual script (print a page with a long quote).
- **Sources:** our design.
- **Baseline:** no rule covers a quote in a printout at commit 37105ab.
- **Arabic and RTL:** The printed mark mirrors with the page's direction.

### DSG-22304 What a quote never changes

- **Parent / sub-features:** child of DSG-22300, children DSG-22304.1 (the limits), DSG-22304.2 (the reader), DSG-22304.3 (limits)
- **What it does:** Keeps a quote a way of setting words apart, and never a change to the words or to the page's own record.
- **Rules and edge cases:**
  - 1. A quote never changes the words it holds and never corrects their spelling or their punctuation.
  - 2. A quote never changes a block's own order or its own place in the page.
  - 3. A quote never changes what a search inside the page finds, on the rule in DSG-21101.
  - 4. A quote never changes the block's own count of words, on the rule in DSG-16104.
  - 5. A quote never appears in the page's own history as a change of its own, on the rule in DSG-4300.
  - 6. A quote never changes what a reader copies out of the page beyond the name line it shows.
  - 7. A quote never survives as a quote in a page the text is pasted into, on the rule in DSG-21304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any quote.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-22300.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Order kept.
  - [ ] Search unchanged.
  - [ ] Count unchanged.
  - [ ] Paste plain.
- **Test plan:** unit (stored text after a quote), manual script (set a quote and copy the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a quote never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
