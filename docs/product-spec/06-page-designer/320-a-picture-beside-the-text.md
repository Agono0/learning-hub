# 06.320 Page designer: a picture beside the text

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block whose text wraps around a picture is DSG-28500, a block whose picture the user describes is DSG-29000, and image data lives in `packages/db/src/repos/images.ts`.

### DSG-32000 A picture beside the text

- **Parent / sub-features:** child of DSG-28500, children DSG-32000.1 (the side), DSG-32000.2 (the reader), DSG-32000.3 (limits)
- **What it does:** Puts a picture beside a block's own words on the side the user picks, and never covers the words.
- **Rules and edge cases:**
  - 1. A picture sits beside a block's own words on the side the user picks, on the rule in DSG-28500.
  - 2. The app never lets a picture cover the words beside it, on the rule in DSG-32004.
  - 3. A user who picks a side sees the picture move at once in the editor, on the rule in DSG-32000.
  - 4. The app never picks a side for the user, on the rule in DSG-32000.
  - 5. A reader sees the picture on the same side as the user, on the rule in DSG-32002.
  - 6. The app never counts a side as a new picture, on the rule in DSG-32004.
  - 7. A user who clears the side sees the picture above the words, on the rule in DSG-32001.
- **Data:** the picture's own side.
- **API and events:** none.
- **UI:** the block editor; states: picture beside.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-28500.
- **Acceptance:**
  - [ ] Side honoured.
  - [ ] Words not covered.
  - [ ] Move at once.
  - [ ] Same side for readers.
  - [ ] Clearing stacks it.
- **Test plan:** unit (side path), manual script (put a picture on each side and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds image bytes at commit 37105ab and no rule covers a picture beside the text.
- **Arabic and RTL:** The side follows the reader's own direction.

### DSG-32001 A picture beside words on a phone

- **Parent / sub-features:** child of DSG-32000, children DSG-32001.1 (the phone), DSG-32001.2 (the reader), DSG-32001.3 (limits)
- **What it does:** Stacks a picture above its words on a phone when the side leaves no room, and never shrinks the words to fit.
- **Rules and edge cases:**
  - 1. A picture beside words stacks above them on a narrow screen, on the rule in DSG-32000.
  - 2. The app never shrinks a block's own words to keep a side, on the rule in DSG-32004.
  - 3. A user who sets a side sees a plain note about narrow screens, on the rule in DSG-32001.
  - 4. The app never cuts a picture to fit beside words on a phone, on the rule in DSG-32001.
  - 5. A reader on a phone sees the picture first, then the words, on the rule in DSG-32000.
  - 6. The app never counts a stack as a lost side, on the rule in DSG-32004.
  - 7. A reader who turns the phone sideways sees the side again, on the rule in DSG-32001.
- **Data:** the picture's own side.
- **API and events:** none.
- **UI:** the block; states: narrow screen.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-32000.
- **Acceptance:**
  - [ ] Stacks on a phone.
  - [ ] Words at their own size.
  - [ ] Note shown.
  - [ ] Picture not cut.
  - [ ] Side back sideways.
- **Test plan:** unit (phone path), manual script (open a page with a side picture on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a picture beside words on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own words.

### DSG-32002 A picture beside a list

- **Parent / sub-features:** child of DSG-32000, children DSG-32002.1 (the list), DSG-32002.2 (the reader), DSG-32002.3 (limits)
- **What it does:** Keeps a picture beside a list's own numbers, and never breaks the list's numbering around it.
- **Rules and edge cases:**
  - 1. A picture beside a list keeps the list's own numbering, on the rule in DSG-32000.
  - 2. The app never restarts a list's own numbers around a picture, on the rule in DSG-32004.
  - 3. A user who puts a picture beside a list sees the numbers stay in order, on the rule in DSG-32002.
  - 4. The app never indents a list to make room for a picture, on the rule in DSG-32002.
  - 5. A reader sees the numbers where the user left them, on the rule in DSG-32000.
  - 6. The app never counts a picture as a list item, on the rule in DSG-32004.
  - 7. A user who removes the picture sees the list as before, on the rule in DSG-32002.
- **Data:** the picture's own side.
- **API and events:** none.
- **UI:** the block editor; states: beside a list.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-32000.
- **Acceptance:**
  - [ ] Numbers in order.
  - [ ] Nothing restarted.
  - [ ] No indent added.
  - [ ] Picture not an item.
  - [ ] List as before on removal.
- **Test plan:** unit (list path), manual script (put a picture beside a numbered list).
- **Sources:** our design.
- **Baseline:** no rule covers a picture beside a list at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.

### DSG-32003 A picture a reader prints beside the words

- **Parent / sub-features:** child of DSG-32000, children DSG-32003.1 (the print), DSG-32003.2 (the reader), DSG-32003.3 (limits)
- **What it does:** Prints a picture on the same side as on screen, and never leaves a blank half sheet.
- **Rules and edge cases:**
  - 1. A printed picture sits on the same side as on screen, on the rule in DSG-32000.
  - 2. The app never leaves a blank half sheet for a side picture, on the rule in DSG-32004.
  - 3. A user who prints sees the picture and words on one sheet, on the rule in DSG-9500.
  - 4. The app never shrinks a printed picture to fit a side, on the rule in DSG-32003.
  - 5. A reader who prints from a phone sees the same layout, on the rule in DSG-32000.
  - 6. The app never counts a printed side as a new block, on the rule in DSG-32004.
  - 7. A user who prints a picture with no side sees it above the words, on the rule in DSG-32003.
- **Data:** the picture's own side.
- **API and events:** none.
- **UI:** the page; states: printing.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-32000.
- **Acceptance:**
  - [ ] Same side on paper.
  - [ ] No blank half.
  - [ ] One sheet.
  - [ ] Picture not shrunk.
  - [ ] Stacked when no side.
- **Test plan:** unit (print path), manual script (print a page with a side picture).
- **Sources:** our design.
- **Baseline:** no rule covers a picture printed beside the words at commit 37105ab.
- **Arabic and RTL:** The side follows the reader's own direction.

### DSG-32004 What a picture's side never changes

- **Parent / sub-features:** child of DSG-32000, children DSG-32004.1 (the limits), DSG-32004.2 (the reader), DSG-32004.3 (limits)
- **What it does:** Keeps a side a place for the picture, and never a change to the words, the picture or a reader's own view.
- **Rules and edge cases:**
  - 1. A side never changes a block's own words, on the rule in DSG-32004.
  - 2. A side never changes a picture's own bytes, on the rule in DSG-32004.
  - 3. A side never changes a picture's own words for a reader who cannot see it, on the rule in DSG-29000.
  - 4. A side never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A side never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A side never changes another block's own picture, on the rule in DSG-32004.
  - 7. A side never changes what the app stores about a reader, on the rule in DSG-32004.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any side.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-32000.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Bytes kept.
  - [ ] Words for readers kept.
  - [ ] Search kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (switch sides and compare the block).
- **Sources:** our design.
- **Baseline:** no rule covers what a picture's side never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
