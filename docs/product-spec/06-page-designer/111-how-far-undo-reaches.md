# 06.111 Page designer: how far undo reaches

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. A page's history is DSG-10302; a save that fails is DSG-10900.

### DSG-11200 Undoing the last change

- **Parent / sub-features:** child of DSG-6000, children DSG-11200.1 (the step), DSG-11200.2 (what it covers), DSG-11200.3 (limits)
- **What it does:** Takes back the user's last change to a page, whatever kind of change it was.
- **Rules and edge cases:**
  - 1. Undo takes back one change at a time, and a change is one press worth of work, such as one block's words, one surface or one move.
  - 2. Typing in a block is one change per pause, so undo takes back a phrase rather than one letter.
  - 3. Undo covers a block's words, its surface, its padding, its order and a page's gap, and nothing about the page's name or address.
  - 4. A change undone and then made again stands as it was, and the app never keeps two copies of it.
  - 5. The app never undoes another person's change, on the rule in DSG-10302.
  - 6. Undo works with no connection, and the app sends the undo when it can, on the rule in DSG-10501.
  - 7. The app never shows a count of steps left and never asks the user to confirm an undo.
- **Data:** edits.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] One change per step.
  - [ ] A phrase, not a letter.
  - [ ] Covers block and page settings.
  - [ ] Never another person's change.
  - [ ] Works offline.
- **Test plan:** unit (each change kind undone), device check with no connection.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer has no undo of its own; a page is saved as it is edited.
- **Arabic and RTL:** Undo follows the page's direction and its controls mirror.

### DSG-11201 Undo after the page was closed

- **Parent / sub-features:** child of DSG-11200, children DSG-11201.1 (the reach), DSG-11201.2 (a reopened page), DSG-11201.3 (limits)
- **What it does:** Says how long a user's undo lasts, so a page reopened tomorrow does not offer yesterday's undo.
- **Rules and edge cases:**
  - 1. Undo reaches the changes made in the visit, and the app clears it when the page is closed.
  - 2. A page reopened shows no undo step from an earlier visit, and the app never offers one.
  - 3. The app never keeps undo across a device restart and never rebuilds it from the page's history.
  - 4. A change made in another tab counts as another visit's, on the rule in DSG-11002.
  - 5. The app never shows an undo control when there is nothing to take back, and it draws the control as absent rather than dead.
  - 6. A user who closes a page with changes waiting loses the undo and keeps the changes, on the rule in DSG-10901.
  - 7. The app never counts how many changes a visit made and never shows a number of steps.
- **Data:** edits.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11200.
- **Acceptance:**
  - [ ] Undo lasts the visit.
  - [ ] Cleared on close.
  - [ ] No undo from the history.
  - [ ] Control absent when empty.
  - [ ] Waiting changes kept.
- **Test plan:** unit (undo after a close), check the control's presence.
- **Sources:** our design.
- **Baseline:** `[ ]` no undo exists.
- **Arabic and RTL:** Direction follows the page.

### DSG-11202 Undo after someone else edited

- **Parent / sub-features:** child of DSG-11200, children DSG-11202.1 (the order), DSG-11202.2 (the other's block), DSG-11202.3 (limits)
- **What it does:** Keeps a user's undo to their own work when another person edited the page in between.
- **Rules and edge cases:**
  - 1. A user's undo takes back their own last change even where another person changed the page after it.
  - 2. The app never undoes a change another person made in order to reach the user's own.
  - 3. Where the block the user changed was deleted by another person, undo puts the block back with the user's words and the app says nothing about the other person.
  - 4. The app never merges two undos into one step.
  - 5. A user's undo never changes another block's order.
  - 6. The app never tells the other person that a change was undone.
  - 7. A page's history names the undo as the user's own change, on the rule in DSG-10302.
- **Data:** edits.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11200.
- **Acceptance:**
  - [ ] Own last change only.
  - [ ] Never another's change.
  - [ ] Deleted block restored with its words.
  - [ ] No merged steps.
  - [ ] No notice to the other person.
- **Test plan:** unit (undo after another's edit and after a deletion).
- **Sources:** our design.
- **Baseline:** `[ ]` no undo and no second editor handling exist.
- **Arabic and RTL:** Direction follows the page.

### DSG-11203 Undo on a phone

- **Parent / sub-features:** child of DSG-11200, children DSG-11203.1 (the control), DSG-11203.2 (the reach), DSG-11203.3 (limits)
- **What it does:** Puts undo where a thumb can reach it on a phone and keeps it from covering the page.
- **Rules and edge cases:**
  - 1. Undo sits in the page header beside the page's other actions, and the app never floats it over the page's blocks.
  - 2. The control is at least the size of a fingertip and sits within reach of a thumb held at the bottom of the phone.
  - 3. A press undoes one change and keeps the page's place, so the block that changed stays in view.
  - 4. The app never asks the user to hold the control to undo several steps.
  - 5. The control carries no count of steps and no mark when nothing is left to undo.
  - 6. The app never puts undo in a menu that needs two presses.
  - 7. A page scrolled far from the changed block returns to it after an undo, so the user sees what changed.
- **Data:** edits.
- **API and events:** none.
- **UI:** the page header on a phone.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11200.
- **Acceptance:**
  - [ ] In the header, not floating.
  - [ ] Fingertip sized.
  - [ ] One change per press.
  - [ ] No count.
  - [ ] Page returns to the changed block.
- **Test plan:** device check on a phone with a long page, unit (scroll after undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no undo exists.
- **Arabic and RTL:** The header mirrors.

### DSG-11204 What undo does not cover

- **Parent / sub-features:** child of DSG-11200, children DSG-11204.1 (no redo chain), DSG-11204.2 (no page level), DSG-11204.3 (limits)
- **What it does:** Keeps undo from becoming a rewind that reaches past the user's own work.
- **Rules and edge cases:**
  - 1. The app offers no redo and no chain of steps, and undo is one change at a time.
  - 2. Undo never takes back a page's deletion, its archive, its sharing or its address, and those have their own ways back.
  - 3. The app never undoes an install of a design, on the rule in MKT-9302.
  - 4. Undo never takes back a session, a note or a journal entry, since those are not page changes.
  - 5. The app never shows a list of the changes a user could undo.
  - 6. No copy calls undo a version history, a rollback or a restore point.
  - 7. The help states in one sentence that undo takes back the last change made in this visit.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11200.
- **Acceptance:**
  - [ ] No redo.
  - [ ] No page level actions.
  - [ ] No install undone.
  - [ ] No list of changes.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no redo path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no undo exists.
- **Arabic and RTL:** The sentence is translated.
