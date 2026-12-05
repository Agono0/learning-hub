# 06.300 Page designer: a block that holds a place on a map

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a phone number is DSG-22900, a block whose text the user marks as a link is DSG-25700, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30000 A block that holds a place on a map

- **Parent / sub-features:** child of DSG-22900, children DSG-30000.1 (the place), DSG-30000.2 (the reader), DSG-30000.3 (limits)
- **What it does:** Shows a place the user picks on a small map, and never sends a reader's own location anywhere.
- **Rules and edge cases:**
  - 1. A place block shows the place's own name and a small map, on the rule in DSG-22900.
  - 2. The app never asks a reader for their own location for a place block, on the rule in DSG-30004.
  - 3. A user who picks a place sees its own name before saving, on the rule in DSG-30000.
  - 4. The app never shows a place the user did not pick, on the rule in DSG-30004.
  - 5. A reader who taps the map opens the place in their own maps app, on the rule in DSG-30000.
  - 6. The app never counts a tap on the map as a page view, on the rule in DSG-30004.
  - 7. A user who moves the place sees the name change with it, on the rule in DSG-30001.
- **Data:** the place's own name and position.
- **API and events:** none.
- **UI:** the block editor; states: place picked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-22900.
- **Acceptance:**
  - [ ] Name and map shown.
  - [ ] No reader location asked.
  - [ ] Name before saving.
  - [ ] Opens in the reader's maps app.
  - [ ] Name follows a move.
- **Test plan:** unit (place path), manual script (add a place block and open it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a place on a map.
- **Arabic and RTL:** The place's own name reads in its own direction, whatever the page's own direction is.

### DSG-30001 A place the user moves after sharing the page

- **Parent / sub-features:** child of DSG-30000, children DSG-30001.1 (the move), DSG-30001.2 (the reader), DSG-30001.3 (limits)
- **What it does:** Updates the place a reader sees when the user moves it, and never leaves a reader with the old one.
- **Rules and edge cases:**
  - 1. A moved place shows its new name and position to a reader, on the rule in DSG-30000.
  - 2. The app never leaves a reader with the place the user moved away from, on the rule in DSG-30004.
  - 3. A user who moves a place sees the new one at once in the editor, on the rule in DSG-30001.
  - 4. The app never keeps two places in one block, on the rule in DSG-30001.
  - 5. A reader who has the page open sees the new place on reload, on the rule in DSG-30000.
  - 6. The app never counts a moved place as a new block, on the rule in DSG-30004.
  - 7. A user who moves a place back sees the old name again, on the rule in DSG-30001.
- **Data:** the place's own name and position.
- **API and events:** none.
- **UI:** the block editor; states: place moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30000.
- **Acceptance:**
  - [ ] New place shown.
  - [ ] Nothing stale.
  - [ ] One place per block.
  - [ ] New place on reload.
  - [ ] Old name back on a move back.
- **Test plan:** unit (move path), manual script (move a place and open the page as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a place the user moves after sharing at commit 37105ab.
- **Arabic and RTL:** Direction follows the place's own name.

### DSG-30002 A place block with no map to show

- **Parent / sub-features:** child of DSG-30000, children DSG-30002.1 (the missing map), DSG-30002.2 (the reader), DSG-30002.3 (limits)
- **What it does:** Shows the place's own name and address when the map cannot load, and never leaves a reader with an empty box.
- **Rules and edge cases:**
  - 1. A place block with no map shows the name and address in words, on the rule in DSG-30000.
  - 2. The app never leaves a reader with an empty box where the map was, on the rule in DSG-30004.
  - 3. A reader who sees the words can still open the place in their maps app, on the rule in DSG-30002.
  - 4. The app never loads a map for a reader who has not scrolled to it, on the rule in DSG-28900.
  - 5. A user who edits the block sees the same words in the editor, on the rule in DSG-30000.
  - 6. The app never counts a missing map as a broken block, on the rule in DSG-30004.
  - 7. A reader whose map loads later sees it fill the space without a shift, on the rule in DSG-30002.
- **Data:** the place's own name and position.
- **API and events:** none.
- **UI:** the block; states: map missing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30000.
- **Acceptance:**
  - [ ] Words shown.
  - [ ] No empty box.
  - [ ] Maps app still works.
  - [ ] Map loads on scroll.
  - [ ] No shift on arrival.
- **Test plan:** unit (missing map path), manual script (block the map's own address and open the page).
- **Sources:** our design.
- **Baseline:** no rule covers a place block with no map to show at commit 37105ab.
- **Arabic and RTL:** The address reads in the user's own direction.

### DSG-30003 A place a reader copies out of the page

- **Parent / sub-features:** child of DSG-30000, children DSG-30003.1 (the copy), DSG-30003.2 (the reader), DSG-30003.3 (limits)
- **What it does:** Lets a reader copy a place's own address as words, and never copies a hidden tracking part.
- **Rules and edge cases:**
  - 1. A copied place comes out as its own name and address in words, on the rule in DSG-30000.
  - 2. The app never copies a hidden part of the map's own address, on the rule in DSG-30004.
  - 3. A reader who copies sees the words before they leave the page, on the rule in DSG-30003.
  - 4. The app never copies the reader's own location with the place, on the rule in DSG-30003.
  - 5. A user who copies the place gets the same words, on the rule in DSG-30000.
  - 6. The app never counts a copy as a share of the page, on the rule in DSG-30004.
  - 7. A reader who pastes the words into a maps app finds the place, on the rule in DSG-30003.
- **Data:** the place's own name and address.
- **API and events:** none.
- **UI:** the block; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30000.
- **Acceptance:**
  - [ ] Words only.
  - [ ] Nothing hidden.
  - [ ] Words shown before copying.
  - [ ] No location copied.
  - [ ] Paste finds the place.
- **Test plan:** unit (copy path), manual script (copy a place and paste it into a maps app).
- **Sources:** our design.
- **Baseline:** no rule covers a place a reader copies out of the page at commit 37105ab.
- **Arabic and RTL:** Copied words keep their own direction.

### DSG-30004 What a place block never does

- **Parent / sub-features:** child of DSG-30000, children DSG-30004.1 (the limits), DSG-30004.2 (the reader), DSG-30004.3 (limits)
- **What it does:** Keeps a place block a name and a spot on a map, and never a way to follow a reader or to change where they are.
- **Rules and edge cases:**
  - 1. A place block never asks a reader for their own location, on the rule in DSG-30004.
  - 2. A place block never changes a reader's own maps app settings, on the rule in DSG-30004.
  - 3. A place block never sends the page's own readers to a place the user did not pick, on the rule in DSG-30000.
  - 4. A place block never changes the block's own position on the page, on the rule in DSG-30004.
  - 5. A place block never changes what a search finds in the page beyond the place's own name, on the rule in DSG-27900.
  - 6. A place block never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A place block never changes what the app stores about the reader, on the rule in DSG-30004.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any place.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30000.
- **Acceptance:**
  - [ ] No location asked.
  - [ ] Reader's app untouched.
  - [ ] Only the picked place.
  - [ ] Position kept.
  - [ ] Search limited to the name.
- **Test plan:** unit (no stored change), manual script (open a page with a place block and check for any location prompt).
- **Sources:** our design.
- **Baseline:** no rule covers what a place block never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
