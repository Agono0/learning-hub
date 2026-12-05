# 06.163 Page designer: a block pinned to the top of the page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A pinned page is DSG-11500 and a block the user hides is DSG-14100. Block order is stored in `packages/db/src/repos/canvas.ts`.

### DSG-16300 A block pinned to the top of the page

- **Parent / sub-features:** child of DSG-11500, children DSG-16300.1 (the pin), DSG-16300.2 (the page), DSG-16300.3 (limits)
- **What it does:** Keeps one block in view while the rest of a long page scrolls under it.
- **Rules and edge cases:**
  - 1. A pinned block stays in view while the page scrolls and the app never scrolls it away with the other blocks.
  - 2. The app keeps the pinned block's place in the page's order and the app never moves it to the first position.
  - 3. The app shows the pinned block once and the app never shows a second copy where it sits in the page.
  - 4. The app never pins more than one block per page and stops the user at the second without a message.
  - 5. The app keeps the pinned block's own size and the app never makes it wider than the page, on the rule in DSG-13500.
  - 6. The app never pins a block the user hid, on the rule in DSG-14100.
  - 7. The app keeps the pinned block's text readable over the page's background and never lets other blocks show through it.
- **Data:** blocks.pinned per page, one at most.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` with `pinned`.
- **UI:** the page body; states: pinned, not pinned.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web page body (path unknown at 37105ab).
- **Dependencies:** DSG-11500, DSG-14100, DSG-13500.
- **Acceptance:**
  - [ ] Stays in view.
  - [ ] Order kept.
  - [ ] Shown once.
  - [ ] One pin per page.
  - [ ] Readable over the page.
- **Test plan:** unit (pin a block), manual script (pin a block on a long page and scroll).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block rows at commit 37105ab with no pinned field.
- **Arabic and RTL:** The pinned block keeps its own direction and alignment and the app never shifts it to the other side.

### DSG-16301 A pinned block on a narrow screen

- **Parent / sub-features:** child of DSG-16300, children DSG-16301.1 (the screen), DSG-16301.2 (the page), DSG-16301.3 (limits)
- **What it does:** Keeps a pinned block from covering the page on a phone.
- **Rules and edge cases:**
  - 1. A pinned block on a narrow screen takes at most a small part of it and the app never covers most of the page with it.
  - 2. The app keeps the page's first block reachable below the pinned one and the app never hides it behind it.
  - 3. The app never shortens the pinned block's text to fit the screen and never cuts it off.
  - 4. The app keeps the pinned block's place when the device rotates and the app never unpins it, on the rule in DSG-14700.
  - 5. The app never shows the pinned block on top of the page's toolbar.
  - 6. The app never shows a line about a pinned block taking space.
  - 7. The app keeps the reading order with the pinned block first for a screen reader, on the rule in DSG-6200.
- **Data:** none.
- **API and events:** none.
- **UI:** the page on a phone; states: pinned, scrolled.
- **Repo placement:** web page body (path unknown), web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-16300, DSG-14700, DSG-6200.
- **Acceptance:**
  - [ ] Small part of the screen.
  - [ ] First block reachable.
  - [ ] Text not cut.
  - [ ] Pin kept on rotate.
  - [ ] Reading order kept.
- **Test plan:** UI (a phone viewport with a pinned block), manual script (scroll a pinned page on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pin on a narrow screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16302 A pinned block that the user deletes

- **Parent / sub-features:** child of DSG-16300, children DSG-16302.1 (the delete), DSG-16302.2 (the page), DSG-16302.3 (limits)
- **What it does:** Keeps the page whole when its pinned block is deleted, and puts the pin back on undo.
- **Rules and edge cases:**
  - 1. Deleting the pinned block leaves the page with no pin and the app never pins another block in its place.
  - 2. The app keeps the page's scroll place through the delete and the app never jumps to the top.
  - 3. The app never shows an empty pinned strip after the delete.
  - 4. Undoing the delete puts the block and its pin back, on the rule in DSG-11100.
  - 5. The app never asks the user to choose another block to pin.
  - 6. The app never shows a line after the delete.
  - 7. The app keeps the page's block count right after the delete, on the rule in DSG-4900.
- **Data:** blocks row removed with its pinned flag.
- **API and events:** DELETE `/api/pages/:id/blocks/:blockId`.
- **UI:** the page body; states: pinned, deleted.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16300, DSG-11100, DSG-4900.
- **Acceptance:**
  - [ ] No pin left.
  - [ ] Scroll place kept.
  - [ ] No empty strip.
  - [ ] Undo restores the pin.
  - [ ] Count right.
- **Test plan:** unit (delete a pinned block), manual script (delete the pinned block and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers deleting a pinned block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16303 A pinned block on a page a guest reads

- **Parent / sub-features:** child of DSG-16300, children DSG-16303.1 (the guest), DSG-16303.2 (the pin), DSG-16303.3 (limits)
- **What it does:** Keeps a guest's reading smooth with a pinned block on the page.
- **Rules and edge cases:**
  - 1. A guest sees the pinned block pinned and the app never shows it as an ordinary block.
  - 2. The app keeps the guest's scroll place when the pinned block loads and the app never jumps them past it.
  - 3. The app never shows the pinned block twice to a guest.
  - 4. The app never hides the pinned block from a guest because it was pinned by the owner.
  - 5. The app keeps the pinned block's text whole in a guest's print or export and the app never prints it on every page.
  - 6. The app never tells the guest that a block is pinned.
  - 7. The app keeps the guest's own zoom while the pinned block stays in view, on the rule in DSG-11400.
- **Data:** none.
- **API and events:** the page read includes the pin for a guest.
- **UI:** the shared page; states: pinned, scrolled.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16300, DSG-2900, DSG-9500.
- **Acceptance:**
  - [ ] Pinned for a guest.
  - [ ] Scroll place kept.
  - [ ] Not shown twice.
  - [ ] Printed once.
  - [ ] No line shown.
- **Test plan:** unit (guest page read), manual script (open a pinned page as a guest and scroll).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pin on a shared page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16304 What a pin never does

- **Parent / sub-features:** child of DSG-16300, children DSG-16304.1 (no order change), DSG-16304.2 (no report), DSG-16304.3 (limits)
- **What it does:** Keeps a pin from reordering a page, duplicating a block or telling anyone about the reader.
- **Rules and edge cases:**
  - 1. A pin never changes the page's block order or its outline and the app never moves the block to the front, on the rule in DSG-14500.
  - 2. The app never copies the pinned block into other pages.
  - 3. The app never keeps the pin when the block is copied to another page, on the rule in DSG-9400.
  - 4. The app never reports a pin and never counts pinned blocks.
  - 5. The app never tells a reader that a block was pinned for them.
  - 6. The app never pins a block on a page the user cannot edit, on the rule in DSG-2000.
  - 7. The help states in one sentence that one block per page can stay in view.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16300, DSG-14500, DSG-9400.
- **Acceptance:**
  - [ ] Order unchanged.
  - [ ] Not copied.
  - [ ] Pin not carried on copy.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (pin a block, copy it to another page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a pin may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
