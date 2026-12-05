# 06.226 Page designer: a page whose blocks the user tints

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's own accent in print is DSG-13202, a page's cover in dark mode is DSG-12303, and a block's settings live in `packages/db/src/repos/canvas.ts`.

### DSG-22600 A page whose blocks the user tints

- **Parent / sub-features:** child of DSG-13202, children DSG-22600.1 (the tint), DSG-22600.2 (the reader), DSG-22600.3 (limits)
- **What it does:** Lets a user give a block a light background colour of its own, and never lets the tint make the block's words hard to read.
- **Rules and edge cases:**
  - 1. A tint sits behind the block's own words and the app never changes the words' own colour to suit it.
  - 2. The app refuses a tint that leaves too little difference from the block's own text and says so once, on the rule in DSG-21901.
  - 3. The app never tints a block the user did not pick.
  - 4. The app never stores the tint on each word and keeps it as the block's own setting.
  - 5. A tinted block keeps its own width and its own place in the page, on the rule in DSG-21400.
  - 6. The app never shows the tint to the page's other readers as a change, on the rule in DSG-22603.
  - 7. The app never applies a tint to the app's own controls.
- **Data:** the block's own tint.
- **API and events:** none.
- **UI:** the page; states: plain, tinted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's tint; `apps/web/app/globals.css` for the colours.
- **Dependencies:** DSG-13202.
- **Acceptance:**
  - [ ] Tint behind the words.
  - [ ] Text colour kept.
  - [ ] Close tint refused.
  - [ ] Only the chosen block.
  - [ ] Controls unaffected.
- **Test plan:** unit (tint applied), manual script (tint a block and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's settings at commit 37105ab and no rule covers a tint.
- **Arabic and RTL:** The tint fills the block's own width in either direction.

### DSG-22601 A tint on a page in dark mode

- **Parent / sub-features:** child of DSG-22600, children DSG-22601.1 (the mode), DSG-22601.2 (the reader), DSG-22601.3 (limits)
- **What it does:** Keeps a tint readable when the page is read in dark mode, and never shows a pale block with pale words.
- **Rules and edge cases:**
  - 1. A tint follows the mode the page is read in and the app never keeps a light tint on a dark page, on the rule in DSG-12303.
  - 2. The app never changes the block's own text colour to make the tint work.
  - 3. A reader in dark mode sees a tinted block darker than its neighbours and the app never shows it lighter.
  - 4. The app never keeps two tints for one block, one for each mode.
  - 5. A tint the owner picked for a light page is kept for when the page is read in a light mode.
  - 6. The app never shows the reader a line about the tint changing.
  - 7. The app never applies a dark mode tint to a printout, on the rule in DSG-13202.
- **Data:** the block's own tint.
- **API and events:** none.
- **UI:** the page; states: light mode, dark mode.
- **Repo placement:** `apps/web/app/globals.css` for the modes; `packages/db/src/repos/canvas.ts` for the tint.
- **Dependencies:** DSG-22600.
- **Acceptance:**
  - [ ] Tint follows the mode.
  - [ ] Text readable.
  - [ ] One tint stored.
  - [ ] Nothing said.
  - [ ] Print uses the light tint.
- **Test plan:** unit (tint per mode), manual script (read a tinted page in dark mode).
- **Sources:** our design.
- **Baseline:** no rule covers a tint in dark mode at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22602 A tint a reader cannot see well

- **Parent / sub-features:** child of DSG-22600, children DSG-22602.1 (the reader), DSG-22602.2 (the page), DSG-22602.3 (limits)
- **What it does:** Lets a reader read a tinted page without the tints, and never hides a block because its tint was the only thing marking it.
- **Rules and edge cases:**
  - 1. A reader who turns tints off reads the page's blocks plain and the app never removes the blocks.
  - 2. The app never writes the reader's choice into the page.
  - 3. The app never keeps the choice for a page the reader opens next, on the rule in DSG-21303.
  - 4. The app never shows the page's other readers that tints were turned off.
  - 5. A block whose tint the page's owner used to mark a warning keeps its own words and the app never adds a mark in place of the tint.
  - 6. A guest sees the tints as the page's owner made them, on the rule in DSG-21503.
  - 7. The app never shows the reader a line about the choice.
- **Data:** the reader's own choice.
- **API and events:** none.
- **UI:** the page; states: tints on, tints off.
- **Repo placement:** `packages/core/src/a11y.ts` for the reader's own choice; `packages/db/src/repos/canvas.ts` for the tints.
- **Dependencies:** DSG-22600.
- **Acceptance:**
  - [ ] Plain blocks.
  - [ ] Nothing written.
  - [ ] Next page default.
  - [ ] Nothing said.
  - [ ] Guest unaffected.
- **Test plan:** unit (tints off), manual script (turn tints off on a tinted page).
- **Sources:** our design.
- **Baseline:** no rule covers a reader turning tints off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22603 A tint in a copy or a printout

- **Parent / sub-features:** child of DSG-22600, children DSG-22603.1 (the copy), DSG-22603.2 (the reader), DSG-22603.3 (limits)
- **What it does:** Carries a tint into a copy and a printout, and never prints a tint so heavy that the words disappear.
- **Rules and edge cases:**
  - 1. A copy of the page keeps the block's own tint as its setting and the app never copies it as a mark in the text.
  - 2. A printed page shows a light tint and the app never prints it as heavy as it looks on screen, on the rule in DSG-20104.
  - 3. The app never prints a dark mode tint, on the rule in DSG-22601.
  - 4. A reader who copies the block's text alone gets no colour.
  - 5. The app never lets a tint turn into a table cell in a page the text is pasted into.
  - 6. A page exported with a tinted block keeps the block's own setting, on the rule in DSG-17802.
  - 7. The app never prints a tint on a page printed without colours, on the rule in DSG-17700.
- **Data:** the block's own tint.
- **API and events:** none.
- **UI:** the page; states: copied, printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the tint; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-22600.
- **Acceptance:**
  - [ ] Copy keeps the setting.
  - [ ] Light in print.
  - [ ] No dark tint printed.
  - [ ] Text copy plain.
  - [ ] No colour printing respected.
- **Test plan:** unit (print a tint), manual script (print a page with a tinted block).
- **Sources:** our design.
- **Baseline:** no rule covers a tint in a copy or printout at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22604 What a tint never changes

- **Parent / sub-features:** child of DSG-22600, children DSG-22604.1 (the limits), DSG-22604.2 (the reader), DSG-22604.3 (limits)
- **What it does:** Keeps a tint a colour behind words, and never a change to the words, the page, or who reads it.
- **Rules and edge cases:**
  - 1. A tint never changes a block's own words, its order, or its place in the page.
  - 2. A tint never changes a link's own colour, on the rule in DSG-21900.
  - 3. A tint never changes a page's own history, on the rule in DSG-4300.
  - 4. A tint never changes a page's own count of words, on the rule in DSG-16104.
  - 5. A tint never changes what a search inside the page finds, on the rule in DSG-21101.
  - 6. A tint never changes what a reader copies out of the page.
  - 7. A tint never survives into a page the text is pasted into, on the rule in DSG-21304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any tint.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-22600.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Link colour kept.
  - [ ] History clean.
  - [ ] Count unchanged.
  - [ ] Copy plain.
- **Test plan:** unit (stored text after a tint), manual script (tint a block and copy the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a tint never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
