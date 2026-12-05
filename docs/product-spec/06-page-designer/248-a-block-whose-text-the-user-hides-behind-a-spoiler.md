# 06.248 Page designer: a block whose text the user hides behind a spoiler

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user hides from the page is DSG-14100, a block the user collapses is DSG-21100, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24800 A block whose text the user hides behind a spoiler

- **Parent / sub-features:** child of DSG-21100, children DSG-24800.1 (the spoiler), DSG-24800.2 (the reader), DSG-24800.3 (limits)
- **What it does:** Lets a user cover a block's own words until a reader asks to see them, and never leaves the words out of the page.
- **Rules and edge cases:**
  - 1. A spoiler shows a plain cover and the words behind it when the reader asks, on the rule in DSG-21100.
  - 2. The app never shows the words to a reader who did not ask.
  - 3. The app never hides the block from the page's own order, on the rule in DSG-21101.
  - 4. A reader who opens a spoiler keeps it open until they leave the page, on the rule in DSG-24801.
  - 5. The app never counts a covered block's own words as visible, on the rule in DSG-16104.
  - 6. A page printed with a spoiler prints the cover, on the rule in DSG-20104.
  - 7. The app never shows a spoiler's own words in a search result outside the page, on the rule in DSG-19900.
- **Data:** the block's own spoiler.
- **API and events:** none.
- **UI:** the page; states: covered, open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's spoiler.
- **Dependencies:** DSG-21100.
- **Acceptance:**
  - [ ] Cover shown.
  - [ ] Words on ask.
  - [ ] Order kept.
  - [ ] Open until leaving.
  - [ ] Printed with the cover.
- **Test plan:** unit (spoiler stored), manual script (cover a block and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a spoiler.
- **Arabic and RTL:** The cover follows the page's own direction.

### DSG-24801 A spoiler a reader opens

- **Parent / sub-features:** child of DSG-24800, children DSG-24801.1 (the opening), DSG-24801.2 (the reader), DSG-24801.3 (limits)
- **What it does:** Keeps a spoiler's own state with the reader while they stay on the page, and never opens it for the next reader.
- **Rules and edge cases:**
  - 1. A reader who opens a spoiler sees the words and the app never covers them again while they read, on the rule in DSG-24800.
  - 2. The app never keeps the spoiler open for another reader, on the rule in DSG-21503.
  - 3. A reader who leaves the page finds the spoiler covered when they come back.
  - 4. The app never counts an opened spoiler as a change to the page, on the rule in DSG-4300.
  - 5. A reader who opens a spoiler on a phone keeps the page's own place, on the rule in DSG-21900.
  - 6. The app never opens a spoiler when a reader scrolls past it.
  - 7. A spoiler the reader opened stays open when they turn the phone, on the rule in DSG-23200.
- **Data:** the block's own spoiler.
- **API and events:** none.
- **UI:** the page; states: opened.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's spoiler.
- **Dependencies:** DSG-24800.
- **Acceptance:**
  - [ ] Opens on ask.
  - [ ] Not for others.
  - [ ] Covered on return.
  - [ ] Place kept.
  - [ ] Not on scroll.
- **Test plan:** unit (opened state), manual script (open a spoiler and leave the page).
- **Sources:** our design.
- **Baseline:** no rule covers a spoiler a reader opens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24802 A spoiler in a page a guest reads

- **Parent / sub-features:** child of DSG-24800, children DSG-24802.1 (the guest), DSG-24802.2 (the reader), DSG-24802.3 (limits)
- **What it does:** Lets a guest open a spoiler and never sends them words the page's own owner covered for a reason.
- **Rules and edge cases:**
  - 1. A guest opens a spoiler the same way a signed in reader does, on the rule in DSG-24800.
  - 2. The app never covers a spoiler for a guest that a signed in reader can open, on the rule in DSG-21503.
  - 3. A guest who copies the page before opening gets the cover, on the rule in DSG-21304.
  - 4. The app never shows a guest a spoiler from a block the owner hid, on the rule in DSG-14100.
  - 5. A guest link that expired shows no spoiler at all, on the rule in DSG-18100.
  - 6. The app never tells a guest why a block was covered.
  - 7. A guest who opens a spoiler and prints the page prints the words, on the rule in DSG-20104.
- **Data:** the block's own spoiler.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's spoiler.
- **Dependencies:** DSG-24800.
- **Acceptance:**
  - [ ] Opens for a guest.
  - [ ] Same as signed in.
  - [ ] Copy before opening has the cover.
  - [ ] Hidden stays hidden.
  - [ ] Print after opening has the words.
- **Test plan:** unit (guest path), manual script (open a guest link and open a spoiler).
- **Sources:** our design.
- **Baseline:** no rule covers a spoiler a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24803 A spoiler and a search inside the page

- **Parent / sub-features:** child of DSG-24800, children DSG-24803.1 (the search), DSG-24803.2 (the reader), DSG-24803.3 (limits)
- **What it does:** Keeps a search from showing words a reader has not opened, and never hides the block from the search.
- **Rules and edge cases:**
  - 1. A search finds a covered block by its own words and shows the cover, on the rule in DSG-21101.
  - 2. The app never shows a covered block's own words in the search's own list.
  - 3. A reader who jumps to a covered block finds it covered and can open it, on the rule in DSG-24801.
  - 4. The app never counts a covered block as missing from the search, on the rule in DSG-21101.
  - 5. A search inside a page with many spoilers counts them like any other block, on the rule in DSG-23403.
  - 6. The app never opens a spoiler to show a match.
  - 7. A reader who searches a word inside a spoiler finds the block, on the rule in DSG-21101.
- **Data:** the block's own spoiler.
- **API and events:** none.
- **UI:** the page; states: search with spoilers.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's spoiler.
- **Dependencies:** DSG-24800.
- **Acceptance:**
  - [ ] Found.
  - [ ] Cover shown.
  - [ ] Words not listed.
  - [ ] Counted.
  - [ ] Nothing opened.
- **Test plan:** unit (search over covered blocks), manual script (search a word inside a spoiler).
- **Sources:** our design.
- **Baseline:** no rule covers a spoiler and a search inside the page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24804 What a spoiler never changes

- **Parent / sub-features:** child of DSG-24800, children DSG-24804.1 (the limits), DSG-24804.2 (the reader), DSG-24804.3 (limits)
- **What it does:** Keeps a spoiler a cover a reader can lift, and never a change to the block's own words or to the page's own record.
- **Rules and edge cases:**
  - 1. A spoiler never changes a block's own words, on the rule in DSG-9200.
  - 2. A spoiler never changes the block's own place in the page's own order, on the rule in DSG-21101.
  - 3. A spoiler never changes the page's own history, on the rule in DSG-4300.
  - 4. A spoiler never changes the page's own count of words, on the rule in DSG-16104.
  - 5. A spoiler never changes what another reader sees, on the rule in DSG-24801.
  - 6. A spoiler never changes the page's own outline, on the rule in DSG-14500.
  - 7. A spoiler never reaches another page with the cover left off, on the rule in DSG-9400.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any spoiler.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's spoiler.
- **Dependencies:** DSG-24800.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Order untouched.
  - [ ] History clean.
  - [ ] Count unchanged.
  - [ ] Others' views unchanged.
- **Test plan:** unit (no stored change beyond the cover), manual script (cover a block and read the page as two readers).
- **Sources:** our design.
- **Baseline:** no rule covers what a spoiler never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
