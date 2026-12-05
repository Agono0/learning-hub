# 06.291 Page designer: a page that tells a reader how long it takes to read

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's own outline is DSG-14500, a block the user hides from the page is DSG-14100, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29100 A page that tells a reader how long it takes to read

- **Parent / sub-features:** child of DSG-14500, children DSG-29100.1 (the time), DSG-29100.2 (the reader), DSG-29100.3 (limits)
- **What it does:** Shows a reader roughly how long the page's own words take to read, and never counts a hidden block or a picture as words.
- **Rules and edge cases:**
  - 1. A page shows one reading time near its own title, on the rule in DSG-14500.
  - 2. The app never counts a block the user hid from the page, on the rule in DSG-14100.
  - 3. A reader sees the time change as the user edits the page, on the rule in DSG-29100.
  - 4. The app never counts a picture as a stretch of words, on the rule in DSG-29104.
  - 5. A user who writes a very short page sees the shortest time the app shows, on the rule in DSG-29100.
  - 6. The app never shows a reading time to a reader on a page with no words, on the rule in DSG-29104.
  - 7. A reader who opens the page on a phone sees the same time as on a wide screen, on the rule in DSG-29102.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: reading time shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Time near the title.
  - [ ] Hidden blocks not counted.
  - [ ] Time follows edits.
  - [ ] Pictures not counted.
  - [ ] Same on a phone.
- **Test plan:** unit (time path), manual script (hide a block and watch the time change).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers a reading time.
- **Arabic and RTL:** The time reads in the reader's own direction, and its own digits stay as they are.

### DSG-29101 A page whose own words are in two languages

- **Parent / sub-features:** child of DSG-29100, children DSG-29101.1 (the two languages), DSG-29101.2 (the reader), DSG-29101.3 (limits)
- **What it does:** Shows a reading time for the language the reader is reading, and never averages two languages into one number.
- **Rules and edge cases:**
  - 1. A page in two languages shows the time for the reader's own language, on the rule in DSG-29100.
  - 2. The app never averages two languages into one reading time, on the rule in DSG-29104.
  - 3. A reader who switches language sees the time change, on the rule in DSG-29101.
  - 4. The app never counts a block written in the other language, on the rule in DSG-29101.
  - 5. A user who writes both sees both times in the editor, on the rule in DSG-29100.
  - 6. The app never shows a reader a time for a language they did not pick, on the rule in DSG-29104.
  - 7. A reader who reads a mixed block sees the time for the words in their own language, on the rule in DSG-29101.
- **Data:** the page's own blocks and their language.
- **API and events:** none.
- **UI:** the page; states: two languages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-29100.
- **Acceptance:**
  - [ ] Time per language.
  - [ ] No average.
  - [ ] Changes on switch.
  - [ ] Other language not counted.
  - [ ] Both shown in the editor.
- **Test plan:** unit (two language path), manual script (write a page in two languages and switch the reader's language).
- **Sources:** our design.
- **Baseline:** no rule covers a page whose own words are in two languages at commit 37105ab.
- **Arabic and RTL:** Each language's own time reads in its own direction.

### DSG-29102 A reading time on a phone

- **Parent / sub-features:** child of DSG-29100, children DSG-29102.1 (the phone), DSG-29102.2 (the reader), DSG-29102.3 (limits)
- **What it does:** Shows the same reading time on a phone as on a wide screen, and never makes a page look longer because it wraps more.
- **Rules and edge cases:**
  - 1. A phone shows the same reading time as a wide screen, on the rule in DSG-29100.
  - 2. The app never adds time because words wrap onto more lines, on the rule in DSG-29104.
  - 3. A reader who turns the phone sideways sees the same time, on the rule in DSG-27000.
  - 4. The app never shows a different time on a second device, on the rule in DSG-29102.
  - 5. A reader who zooms the page sees the time stay as it was, on the rule in DSG-29102.
  - 6. The app never counts a caption under a picture as reading time, on the rule in DSG-15500.
  - 7. A reader who opens the page again sees the same number, on the rule in DSG-29100.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page on a phone; states: reading time.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-29100.
- **Acceptance:**
  - [ ] Same time as wide.
  - [ ] No extra time for wrapping.
  - [ ] Same when sideways.
  - [ ] Same on a second device.
  - [ ] Captions not counted.
- **Test plan:** unit (phone path), manual script (open the same page on a phone and a laptop).
- **Sources:** our design.
- **Baseline:** no rule covers a reading time on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### DSG-29103 A reading time the user turns off

- **Parent / sub-features:** child of DSG-29100, children DSG-29103.1 (the off switch), DSG-29103.2 (the reader), DSG-29103.3 (limits)
- **What it does:** Lets a user hide the reading time from their page, and never changes the page's own words when they do.
- **Rules and edge cases:**
  - 1. A page with the time turned off shows no time at all, on the rule in DSG-29100.
  - 2. The app never leaves a gap where the time sat, on the rule in DSG-29104.
  - 3. A user who turns it off sees the page as it was otherwise, on the rule in DSG-29103.
  - 4. The app never applies that choice to the user's other pages, on the rule in DSG-29103.
  - 5. A reader sees no time on that page and the time on others, on the rule in DSG-29100.
  - 6. The app never counts the off switch as a change to the page's own blocks, on the rule in DSG-29104.
  - 7. A user who turns it back on sees the same number as before, on the rule in DSG-29103.
- **Data:** the page's own settings.
- **API and events:** none.
- **UI:** the page settings; states: time off.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-29100.
- **Acceptance:**
  - [ ] No time shown.
  - [ ] No gap.
  - [ ] Page otherwise unchanged.
  - [ ] Other pages keep theirs.
  - [ ] Same number when back on.
- **Test plan:** unit (off path), manual script (turn the time off and open the page as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reading time the user turns off at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### DSG-29104 What a reading time never changes

- **Parent / sub-features:** child of DSG-29100, children DSG-29104.1 (the limits), DSG-29104.2 (the reader), DSG-29104.3 (limits)
- **What it does:** Keeps a reading time a rough number beside the title, and never a change to the page or a claim about the reader.
- **Rules and edge cases:**
  - 1. A reading time never changes the page's own words or blocks, on the rule in DSG-3400.
  - 2. A reading time never changes the page's own title, on the rule in DSG-29104.
  - 3. A reading time never changes what a search finds in the page, on the rule in DSG-27900.
  - 4. A reading time never changes the page's own outline, on the rule in DSG-14500.
  - 5. A reading time never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A reading time never changes what the app stores about the reader, on the rule in DSG-29104.
  - 7. A reading time never changes what a printed copy of the page shows, on the rule in DSG-24300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any time.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-29100.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Title kept.
  - [ ] Search unchanged.
  - [ ] Outline kept.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change), manual script (add words and check nothing but the time changed).
- **Sources:** our design.
- **Baseline:** no rule covers what a reading time never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.
