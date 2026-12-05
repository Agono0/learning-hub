# 06.315 Page designer: a block the user pins while a reader scrolls

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user moves into the side column is DSG-28300, a block the user stars is DSG-27500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31500 A block the user pins while a reader scrolls

- **Parent / sub-features:** child of DSG-28300, children DSG-31500.1 (the pin), DSG-31500.2 (the reader), DSG-31500.3 (limits)
- **What it does:** Keeps one block at the top of a reader's screen while the rest scrolls, and never covers the words under it.
- **Rules and edge cases:**
  - 1. A pinned block stays at the top of a reader's screen while the page scrolls, on the rule in DSG-28300.
  - 2. The app never lets a pinned block cover the words under it, on the rule in DSG-31504.
  - 3. A user who pins a block sees a plain mark on it in the editor, on the rule in DSG-31500.
  - 4. The app never pins a second block in the same place, on the rule in DSG-31500.
  - 5. A reader who scrolls to the end sees the pinned block still at the top, on the rule in DSG-31502.
  - 6. The app never counts a pin as a new block, on the rule in DSG-31504.
  - 7. A user who unpins sees the block scroll as any other, on the rule in DSG-31501.
- **Data:** the block's own pin state.
- **API and events:** none.
- **UI:** the block editor; states: pinned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28300.
- **Acceptance:**
  - [ ] Stays at the top.
  - [ ] Nothing covered.
  - [ ] Mark in the editor.
  - [ ] One pin only.
  - [ ] Unpin scrolls.
- **Test plan:** unit (pin path), manual script (pin a block and scroll a long page as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a pinned block.
- **Arabic and RTL:** The pinned block keeps its own place on the side the reader's direction starts from.

### DSG-31501 A page where every block is pinned

- **Parent / sub-features:** child of DSG-31500, children DSG-31501.1 (the many pins), DSG-31501.2 (the reader), DSG-31501.3 (limits)
- **What it does:** Refuses more than one pinned block in one place, and never stacks them over each other.
- **Rules and edge cases:**
  - 1. A user who pins a second block in the same place sees one plain line, on the rule in DSG-31500.
  - 2. The app never stacks two pinned blocks over each other, on the rule in DSG-31504.
  - 3. A user who sees the line can move the pin or unpin the first, on the rule in DSG-31501.
  - 4. The app never unpins the first block on its own, on the rule in DSG-31501.
  - 5. A reader sees one pinned block at most, on the rule in DSG-31500.
  - 6. The app never counts a refused pin as a lost block, on the rule in DSG-31504.
  - 7. A user who pins a block at the bottom sees it there, on the rule in DSG-31501.
- **Data:** the blocks' own pin state.
- **API and events:** none.
- **UI:** the block editor; states: pin refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing stacked.
  - [ ] First pin kept.
  - [ ] One pin for readers.
  - [ ] Bottom pin allowed.
- **Test plan:** unit (many-pins path), manual script (pin two blocks at the top of one page).
- **Sources:** our design.
- **Baseline:** no rule covers a page where every block is pinned at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-31502 A pinned block on a phone

- **Parent / sub-features:** child of DSG-31500, children DSG-31502.1 (the small screen), DSG-31502.2 (the reader), DSG-31502.3 (limits)
- **What it does:** Keeps a pinned block short enough to leave room on a phone, and never lets it fill the screen.
- **Rules and edge cases:**
  - 1. A pinned block on a phone takes only the room its own words need, on the rule in DSG-31500.
  - 2. The app never lets a pinned block fill a phone's own screen, on the rule in DSG-31504.
  - 3. A user who pins a long block sees a plain note about the phone, on the rule in DSG-31502.
  - 4. The app never cuts a pinned block's own words to fit, on the rule in DSG-31502.
  - 5. A reader on a phone sees at least one line of the page under the pin, on the rule in DSG-31500.
  - 6. The app never counts a long pin as a broken page, on the rule in DSG-31504.
  - 7. A user who pins a short block sees no note, on the rule in DSG-31502.
- **Data:** the block's own words.
- **API and events:** none.
- **UI:** the block; states: pinned on a phone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31500.
- **Acceptance:**
  - [ ] Room kept for the page.
  - [ ] Nothing fills the screen.
  - [ ] Note shown.
  - [ ] Words not cut.
  - [ ] No note for a short block.
- **Test plan:** unit (phone path), manual script (pin a long block and open the page on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a pinned block on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own words.

### DSG-31503 A pinned block a reader cannot dismiss

- **Parent / sub-features:** child of DSG-31500, children DSG-31503.1 (the dismissal), DSG-31503.2 (the reader), DSG-31503.3 (limits)
- **What it does:** Lets a reader close a pinned block for their own visit, and never changes the page for anyone else.
- **Rules and edge cases:**
  - 1. A reader can close a pinned block for their own visit, on the rule in DSG-31500.
  - 2. The app never changes the page for other readers from one reader's close, on the rule in DSG-31504.
  - 3. A reader who closes sees the page without the pin until they reload, on the rule in DSG-31503.
  - 4. The app never tells the user that a reader closed it, on the rule in DSG-31503.
  - 5. A user who opens their own page sees the pin as set, on the rule in DSG-31500.
  - 6. The app never counts a close as an unpin, on the rule in DSG-31504.
  - 7. A reader who reloads sees the pin again, on the rule in DSG-31503.
- **Data:** the reader's own visit.
- **API and events:** none.
- **UI:** the page for a reader; states: pin closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31500.
- **Acceptance:**
  - [ ] Close available.
  - [ ] Other readers unaffected.
  - [ ] Pin back on reload.
  - [ ] User not told.
  - [ ] Not counted as an unpin.
- **Test plan:** unit (close path), manual script (close a pin and reload the page).
- **Sources:** our design.
- **Baseline:** no rule covers a pinned block a reader cannot dismiss at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### DSG-31504 What a pin never changes

- **Parent / sub-features:** child of DSG-31500, children DSG-31504.1 (the limits), DSG-31504.2 (the reader), DSG-31504.3 (limits)
- **What it does:** Keeps a pin a place on a reader's screen, and never a change to the block's words, the page or a reader's own view.
- **Rules and edge cases:**
  - 1. A pin never changes a block's own words, on the rule in DSG-31504.
  - 2. A pin never changes a block's own place in the page's own order, on the rule in DSG-31504.
  - 3. A pin never changes another block's own settings, on the rule in DSG-31504.
  - 4. A pin never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A pin never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A pin never changes what a reader's own printed copy shows, on the rule in DSG-9500.
  - 7. A pin never changes what the app stores about a reader, on the rule in DSG-31504.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any pin.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31500.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Other blocks kept.
  - [ ] Search kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (pin and unpin and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a pin never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
