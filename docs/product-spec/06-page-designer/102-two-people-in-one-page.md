# 06.102 Page designer: two people in one page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/` and `apps/worker/src/index.ts`. Comments are DSG-9700 in the marketplace's numbering only; the designer's own comments are DSG-5400.

### DSG-10300 A second person editing a page

- **Parent / sub-features:** child of DSG-8600, children DSG-10300.1 (their blocks), DSG-10300.2 (the other's cursor), DSG-10300.3 (limits)
- **What it does:** Lets two people edit one page without either one's work disappearing.
- **Rules and edge cases:**
  - 1. Two people editing one page keep both sets of changes, and the app never lets the later save replace the earlier one.
  - 2. Each person sees a block the other is editing marked with that person's name, and the mark goes when they finish.
  - 3. The app never shows a cursor or a selection inside another person's block, only the block's mark.
  - 4. A block one person is editing stays readable to the other, and the app never locks a block against reading.
  - 5. Where two people edit the same block's words, the app keeps both sets in the order they arrived and says in one line that the block was edited by two people.
  - 6. The app never merges two edits to one block into one set of words, since it cannot know which words were meant.
  - 7. A page edited by two people keeps one history, and the app never shows two histories side by side.
- **Data:** blocks, edits.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes, worker.
- **Dependencies:** DSG-8600.
- **Acceptance:**
  - [ ] Both sets of changes kept.
  - [ ] Block mark with a name.
  - [ ] No other cursor shown.
  - [ ] No block locked.
  - [ ] Two editor line on a clash.
- **Test plan:** two device check editing one page, unit (same block edited twice).
- **Sources:** our design.
- **Baseline:** `[ ]` the designer saves a page whole and has no notion of a second editor. `apps/worker/src/index.ts` runs the worker's routes and nothing merges edits.
- **Arabic and RTL:** The block mark follows the page's direction.

### DSG-10301 A page edited while a reader reads it

- **Parent / sub-features:** child of DSG-10300, children DSG-10301.1 (reader's copy), DSG-10301.2 (when it refreshes), DSG-10301.3 (limits)
- **What it does:** Keeps a reader's copy steady while two people edit the page behind it.
- **Rules and edge cases:**
  - 1. A reader's copy stays as it was when they opened it, whatever the editors do.
  - 2. A reader who opens the page again sees the newest state, and the app never refreshes a copy under a reader's eyes.
  - 3. The app never tells a reader that a page changed while they read it.
  - 4. A reader's copy keeps its blocks' surfaces and text pairs for the reader's mode, as DSG-9302 says.
  - 5. Where an editor deletes a block a reader is reading, the reader's copy keeps it until they leave.
  - 6. The app never counts a reader's time on a page and never tells an editor who read what.
  - 7. A page with no share open draws the editors' newest state, since there is no reader to hold still.
- **Data:** page.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-10300.
- **Acceptance:**
  - [ ] Reader's copy steady.
  - [ ] Fresh on reopen.
  - [ ] No change notice.
  - [ ] Deleted block stays for the reader.
  - [ ] No reading record.
- **Test plan:** unit (edit while a reader's copy is open), check the reader's copy after reopening.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists to hold a reader's copy.
- **Arabic and RTL:** Direction follows the page.

### DSG-10302 A page that keeps being edited

- **Parent / sub-features:** child of DSG-10300, children DSG-10302.1 (history), DSG-10302.2 (undo), DSG-10302.3 (limits)
- **What it does:** Keeps one history a user can read, whatever number of people edited the page.
- **Rules and edge cases:**
  - 1. A page keeps one history of its changes, and each entry names the person who made it.
  - 2. The history holds at most two hundred entries, and the app drops the oldest rather than refusing a change.
  - 3. A user's undo works on their own last change, and the app never undoes another person's change.
  - 4. The app never offers a rewind to an earlier point, since that would undo other people's work.
  - 5. A history entry names the block that changed and the kind of change, and never the words that were replaced.
  - 6. Where a change arrives from another device of the same user, the history names the user once, not twice.
  - 7. A page's history is never shared with a reader, and the share view offers no history.
- **Data:** page history.
- **API and events:** none.
- **UI:** the page settings.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10300.
- **Acceptance:**
  - [ ] One history, names attached.
  - [ ] Two hundred entry cap.
  - [ ] Undo on one's own change.
  - [ ] No rewind.
  - [ ] No replaced words kept.
- **Test plan:** unit (history across two editors), check the share view for a history.
- **Sources:** our design.
- **Baseline:** `[ ]` no page history exists.
- **Arabic and RTL:** History entries follow the reader's direction.

### DSG-10303 Two people making the same change

- **Parent / sub-features:** child of DSG-10300, children DSG-10303.1 (same block), DSG-10303.2 (same page), DSG-10303.3 (limits)
- **What it does:** Keeps a page from showing a change twice when two people make it at once.
- **Rules and edge cases:**
  - 1. Where two people tick the same box at once, the box stands ticked and the app never writes two ticks.
  - 2. Where two people move one block to the same place, the block stands in that place once.
  - 3. Where two people delete one block, the block is gone and the app says nothing about the second delete.
  - 4. Where two people add a block at the same place, both blocks stand and their order follows the order the changes arrived.
  - 5. The app never treats two identical changes as one and never drops a change because it looks like another.
  - 6. A change that arrives twice from one device is applied once, since the device sends it with the same mark both times.
  - 7. The app never asks the user to choose between two identical changes.
- **Data:** blocks, edits.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes, worker.
- **Dependencies:** DSG-10300.
- **Acceptance:**
  - [ ] One tick.
  - [ ] One place for a moved block.
  - [ ] Delete applied once.
  - [ ] Two additions both kept.
  - [ ] One device's repeat applied once.
- **Test plan:** unit (each pair of changes at once), check a repeated send from one device.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge path exists.
- **Arabic and RTL:** Direction independent.

### DSG-10304 What two editors do not get

- **Parent / sub-features:** child of DSG-10300, children DSG-10304.1 (no presence), DSG-10304.2 (no voice), DSG-10304.3 (limits)
- **What it does:** Keeps the app from turning a page into a meeting room.
- **Rules and edge cases:**
  - 1. A page shows no list of who is looking at it, no presence dot and no count of people.
  - 2. The app offers no chat, no call and no cursor to follow inside a page.
  - 3. The app never tells a user when another person opens the page or leaves it.
  - 4. A page never holds a note about who is editing what, and the block mark is the only sign of another person.
  - 5. The app never reserves a block for a person who has stepped away.
  - 6. The app keeps no record of how long a person spent on a page.
  - 7. The help states in one sentence that two people can edit one page and see each other's blocks marked.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10300.
- **Acceptance:**
  - [ ] No presence list.
  - [ ] No chat or call.
  - [ ] No open or leave notice.
  - [ ] No reservation.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no presence or call path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no second editor exists, so no presence could be drawn.
- **Arabic and RTL:** The sentence is translated.
