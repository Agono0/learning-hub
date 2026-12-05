# 06.141 Page designer: a block the user hides from the page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Blocks live in the block model at DSG-4000 and a page prints on the rule in DSG-9500. Blocks are stored through `packages/db/src/repos/canvas.ts` and the page menu is DSG-1200.

### DSG-14100 A block the user hides

- **Parent / sub-features:** child of DSG-4000, children DSG-14100.1 (the hide), DSG-14100.2 (the page), DSG-14100.3 (limits)
- **What it does:** Lets the user keep a block on a page without showing it, so the text stays for later without standing in the way.
- **Rules and edge cases:**
  - 1. A block the user hides stays on the page and the app never deletes it.
  - 2. A hidden block takes no room on the page and the block after it moves up.
  - 3. The app keeps the block's place in the page's order and shows it there when the user unhides it.
  - 4. The app never hides a block on its own and never hides one for being empty.
  - 5. A hidden block keeps its own text, its appearance and its kind.
  - 6. The user unhides a block from the block's own menu and the app never asks for a reason.
  - 7. The app never shows a line after a block is hidden.
- **Data:** blocks.hidden (boolean, default false), migration 040, on the block row.
- **API and events:** PATCH `/api/blocks/:id` with `hidden`; emits `block.updated`.
- **UI:** the block menu; states: shown, hidden, unhidden.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-1200.
- **Acceptance:**
  - [ ] Block kept.
  - [ ] No room taken.
  - [ ] Place in the order kept.
  - [ ] Text and kind kept.
  - [ ] No line shown.
- **Test plan:** unit (hidden flag round trip), UI (block menu), manual script (hide a block, unhide it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores block rows at commit 37105ab and carries no hidden flag.
- **Arabic and RTL:** Direction independent.

### DSG-14101 A hidden block the user wants back

- **Parent / sub-features:** child of DSG-14100, children DSG-14101.1 (the find), DSG-14101.2 (the show), DSG-14101.3 (limits)
- **What it does:** Gives the user a way to find the blocks they hid, so a hidden block is not a block they lost.
- **Rules and edge cases:**
  - 1. A page with hidden blocks shows one control saying how many there are and the app never lists them on the page itself.
  - 2. The control opens a short list of hidden blocks with the first line of each block's text.
  - 3. A block shown from that list comes back where it stood and the app never moves it to the end.
  - 4. The app never shows a hidden block's full text in the list beyond its first line.
  - 5. The app never counts hidden blocks in anything outside that control.
  - 6. A page with no hidden blocks shows no control at all.
  - 7. The app never shows a line after a block comes back.
- **Data:** blocks.hidden read for the count.
- **API and events:** GET `/api/pages/:id` returns hidden blocks with their first line.
- **UI:** the page footer; states: none hidden, some hidden, list open.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14100.
- **Acceptance:**
  - [ ] One control with a count.
  - [ ] First line only in the list.
  - [ ] Block back in its place.
  - [ ] No control when nothing is hidden.
  - [ ] No line shown.
- **Test plan:** unit (hidden block list), UI (footer control), manual script (hide three blocks, show the middle one).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden flag exists at commit 37105ab.
- **Arabic and RTL:** The first line of an Arabic block keeps its direction in the list and the count uses Arabic numerals under the numbers research file.

### DSG-14102 A hidden block and the page's print

- **Parent / sub-features:** child of DSG-14100, children DSG-14102.1 (the print), DSG-14102.2 (the copy), DSG-14102.3 (limits)
- **What it does:** Keeps a hidden block out of a printout and out of a copy, so hiding a block means what the user expects.
- **Rules and edge cases:**
  - 1. A hidden block is left out of a page's print and the app never prints it in a lighter colour.
  - 2. A hidden block is left out of a page copied to another page and the app never copies it hidden.
  - 3. The app never leaves a gap where a hidden block stood in a printout.
  - 4. The app never prints the control that counts hidden blocks, on the rule in DSG-9500.
  - 5. A page exported as a file leaves hidden blocks out and the app never adds a note about them.
  - 6. The app never shows a line about hidden blocks in a printout.
  - 7. A page whose blocks are all hidden prints an empty page and the app never shows an error.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: some hidden, all hidden.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14100, DSG-9500, DSG-13100.
- **Acceptance:**
  - [ ] Not printed.
  - [ ] Not copied.
  - [ ] No gap left.
  - [ ] Control not printed.
  - [ ] Empty print with no error.
- **Test plan:** unit (print list of blocks), manual script (print a page with hidden blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden flag exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14103 A hidden block and a link into the page

- **Parent / sub-features:** child of DSG-14100, children DSG-14103.1 (the link), DSG-14103.2 (the words), DSG-14103.3 (limits)
- **What it does:** Keeps a link to a hidden block from landing the user on nothing.
- **Rules and edge cases:**
  - 1. A link to a hidden block opens the page at the block's place and the app never leaves the user at the top.
  - 2. The app never shows the hidden block because a link pointed at it.
  - 3. The app never shows a line saying the block is hidden.
  - 4. A link to a hidden block on a page the user cannot edit still opens the page and the app never shows the block.
  - 5. The app never moves the hidden block's place to make a link land.
  - 6. A link to a hidden block that has since been deleted opens the page at its old place and the app never shows an error.
  - 7. The app never counts links into hidden blocks.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: link landed, block still hidden.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14100, DSG-14101.
- **Acceptance:**
  - [ ] Link lands at the place.
  - [ ] Block stays hidden.
  - [ ] No line shown.
  - [ ] Deleted block lands on the page.
  - [ ] Place not moved.
- **Test plan:** unit (link target on a hidden block), manual script (open a link to a hidden block).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden flag exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14104 What a hidden block never does

- **Parent / sub-features:** child of DSG-14100, children DSG-14104.1 (no secret), DSG-14104.2 (no report), DSG-14104.3 (limits)
- **What it does:** Keeps hiding a block from reading as a secret or as a way to keep something from another person.
- **Rules and edge cases:**
  - 1. A hidden block is never presented as private and the app never says another person cannot see it.
  - 2. A person who can open the page can show a hidden block and the app never locks it away.
  - 3. The app never asks for a password or a code to show a hidden block.
  - 4. The app never reports a hidden block and never counts hidden blocks for anyone.
  - 5. The app never tells another person that a block was hidden.
  - 6. The app never keeps a hidden block's text out of a backup, on the rule in DSG-9700.
  - 7. The help states in one sentence that hiding a block only keeps it off the page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14100.
- **Acceptance:**
  - [ ] Not presented as private.
  - [ ] No password.
  - [ ] Nothing reported.
  - [ ] Backup still holds it.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (hide a block, take a backup), check no share path reads the flag.
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden flag exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
