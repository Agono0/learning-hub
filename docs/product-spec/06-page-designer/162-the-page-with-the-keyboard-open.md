# 06.162 Page designer: the page with the keyboard open

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Editing with a keyboard only is DSG-7900 and the page on a phone is DSG-5400. The page body is rendered by the web app.

### DSG-16200 The page with the keyboard open

- **Parent / sub-features:** child of DSG-5400, children DSG-16200.1 (the block), DSG-16200.2 (the page), DSG-16200.3 (limits)
- **What it does:** Keeps the block the user is typing in above the on-screen keyboard.
- **Rules and edge cases:**
  - 1. The block being edited stays above the on-screen keyboard and the app never hides it behind the keys.
  - 2. The app keeps the page's own scroll place apart from the scroll the keyboard needs and the app never loses it when the keys close.
  - 3. The app never shrinks the block to fit above the keys and never hides its last line.
  - 4. The app never closes the keys while the user is typing.
  - 5. The app keeps the cursor visible above the keys and the app never scrolls past it.
  - 6. The app never moves the page's other blocks when the keys open.
  - 7. The app keeps the page's toolbar above the keys and the app never puts it under them.
- **Data:** none.
- **API and events:** none.
- **UI:** the page on a phone; states: keys open, keys closed.
- **Repo placement:** web page body (path unknown at 37105ab), web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-5400, DSG-7900, DSG-12100.
- **Acceptance:**
  - [ ] Block above the keys.
  - [ ] Scroll place kept.
  - [ ] No block shrunk.
  - [ ] Cursor visible.
  - [ ] Toolbar above the keys.
- **Test plan:** UI (a phone viewport with the keys open), manual script (type in a block near the page's bottom).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's text styles at commit 37105ab and no rule covers the on-screen keyboard.
- **Arabic and RTL:** Direction independent.

### DSG-16201 A block added while the keys are open

- **Parent / sub-features:** child of DSG-16200, children DSG-16201.1 (the new block), DSG-16201.2 (the keys), DSG-16201.3 (limits)
- **What it does:** Puts a block the user adds with the keys open where they can see it.
- **Rules and edge cases:**
  - 1. A block added while the keys are open appears above them and the app never adds it below the keys.
  - 2. The app keeps the keys open for the new block and the app never closes and reopens them.
  - 3. The app puts the cursor in the new block at once and the app never asks the user to tap it.
  - 4. The app never adds the block above the one being edited.
  - 5. The app never scrolls the page to the top for a new block.
  - 6. The app never shows a line about the keys.
  - 7. The app keeps the block's place when the keys close and never moves it.
- **Data:** blocks row for the new block.
- **API and events:** POST `/api/pages/:id/blocks`.
- **UI:** the page on a phone; states: block added, cursor placed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web page body (path unknown).
- **Dependencies:** DSG-16200, DSG-15300.
- **Acceptance:**
  - [ ] Block above the keys.
  - [ ] Keys stay open.
  - [ ] Cursor placed.
  - [ ] No scroll to top.
  - [ ] Place kept when they close.
- **Test plan:** UI (add a block with the keys open), manual script (add a block at the page's bottom on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers adding a block with the keys open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16202 A page whose text the user types with the keys covering it

- **Parent / sub-features:** child of DSG-16200, children DSG-16202.1 (the text), DSG-16202.2 (the scroll), DSG-16202.3 (limits)
- **What it does:** Keeps the line being typed visible on a page too tall to fit above the keys.
- **Rules and edge cases:**
  - 1. On a page too tall for the space above the keys, the app scrolls the block so the line being typed stays visible and never scrolls the line under them.
  - 2. The app keeps the block's own scroll separate from the page's and the app never moves the page's other blocks.
  - 3. The app never leaves the cursor one line above the keys without showing it.
  - 4. The app keeps the words already typed and never loses them on a scroll.
  - 5. The app never moves the caret to the start of the block on a scroll.
  - 6. The app never shows a line about the page being too tall.
  - 7. The app keeps the scroll where the user left it when the keys close.
- **Data:** none.
- **API and events:** none.
- **UI:** the page on a phone; states: line visible, keys closed.
- **Repo placement:** web page body (path unknown), web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-16200, DSG-15900.
- **Acceptance:**
  - [ ] Typed line visible.
  - [ ] Page scroll separate.
  - [ ] Words kept.
  - [ ] Caret kept.
  - [ ] Scroll place kept.
- **Test plan:** UI (a tall block on a phone), manual script (type at the end of a long block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a line under the keys at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16203 The keys in a page of another direction

- **Parent / sub-features:** child of DSG-16200, children DSG-16203.1 (the direction), DSG-16203.2 (the keys), DSG-16203.3 (limits)
- **What it does:** Keeps a right to left page's block and cursor right when the keys open.
- **Rules and edge cases:**
  - 1. A right to left block keeps its text to the right of the screen while the keys are open and the app never shifts it to the left.
  - 2. The app keeps the cursor's side in a mixed direction line and the app never moves it to the other end.
  - 3. The app never mirrors the keys' own position for a right to left page.
  - 4. The app keeps a left to right word's own direction inside the block and never flips it, on the rule in DSG-6300.
  - 5. The app never reverses the punctuation at the end of a line when the keys open.
  - 6. The app never shows a line about a direction.
  - 7. The app keeps the block's alignment as the user set it and never resets it.
- **Data:** none.
- **API and events:** none.
- **UI:** the page on a phone; states: right to left block, mixed line.
- **Repo placement:** web page body (path unknown), web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-16200, DSG-6300, DSG-1700.
- **Acceptance:**
  - [ ] Text stays to the right.
  - [ ] Cursor side kept.
  - [ ] Left to right word kept.
  - [ ] Punctuation kept.
  - [ ] Alignment kept.
- **Test plan:** UI (a right to left page with the keys open), manual script (type a mixed line on a phone).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers the keys in a right to left page at commit 37105ab.
- **Arabic and RTL:** The block's text stays right aligned and the keys never cover its right edge.

### DSG-16204 What the keys never do

- **Parent / sub-features:** child of DSG-16200, children DSG-16204.1 (no save), DSG-16204.2 (no report), DSG-16204.3 (limits)
- **What it does:** Keeps the on-screen keyboard from saving, sending or reporting anything about the page.
- **Rules and edge cases:**
  - 1. The keys never save the page and the app never treats the keys closing as a save, on the rule in DSG-8500.
  - 2. The app never sends the page's text anywhere while the user types, on the rule in DSG-3800.
  - 3. The app never reports how long the keys were open or how fast the user typed.
  - 4. The app never counts a keystroke.
  - 5. The app never shows a suggestion of its own above the keys.
  - 6. The app never changes the device's own keyboard settings.
  - 7. The help states in one sentence that the page keeps the block being edited above the keys.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16200, DSG-8500, DSG-3800.
- **Acceptance:**
  - [ ] No save from the keys.
  - [ ] Nothing sent while typing.
  - [ ] Nothing reported.
  - [ ] No keystroke counted.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (type a block and close the keys without saving).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what the keys may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
