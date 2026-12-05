# 06.138 Page designer: a page locked against edits

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Page rows are read and written in `packages/db/src/repos/canvas.ts` and a page's own menu is DSG-1200. A block's appearance comes from `packages/core/src/design-tokens/index.ts`.

### DSG-13800 A page its user locks

- **Parent / sub-features:** child of DSG-1200, children DSG-13800.1 (the lock), DSG-13800.2 (the page), DSG-13800.3 (limits)
- **What it does:** Lets the user lock a page they have finished so a stray key press cannot change it while they read it.
- **Rules and edge cases:**
  - 1. A page its user locks keeps every block as it stands and the app never changes a block on a locked page.
  - 2. The app keeps the lock with the page and the page opens locked the next time.
  - 3. A locked page still scrolls, still opens a block's text for reading and still prints.
  - 4. The app never locks a page on its own and never locks a page after a stretch of no edits.
  - 5. The user unlocks the page from the same menu that locked it and the app never asks for a password.
  - 6. The lock belongs to the page and the app never locks the whole account or another page.
  - 7. The app never shows a line after a page is locked.
- **Data:** pages.locked (boolean, default false), migration 040, on the page row.
- **API and events:** PATCH `/api/pages/:id` with `locked`; emits `page.updated`.
- **UI:** the page menu carries a lock entry; states: locked, unlocked, saving, offline (the lock is kept locally and sent later).
- **Repo placement:** core page module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-1200, DSG-4000.
- **Acceptance:**
  - [ ] Blocks unchanged while locked.
  - [ ] Lock kept on reopen.
  - [ ] Reading, scrolling and printing still work.
  - [ ] Unlock needs no password.
  - [ ] No line shown.
- **Test plan:** unit (lock flag round trip), UI (menu entry), manual script (lock a page, type into it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads and writes page rows at commit 37105ab and carries no lock flag.
- **Arabic and RTL:** Direction independent; the lock icon sits on the same side as the rest of the menu.

### DSG-13801 A block selected on a locked page

- **Parent / sub-features:** child of DSG-13800, children DSG-13801.1 (the selection), DSG-13801.2 (the keys), DSG-13801.3 (limits)
- **What it does:** Keeps a locked page from accepting an edit through a block that is already selected when the page is locked.
- **Rules and edge cases:**
  - 1. A block selected on a locked page shows no cursor and the app never takes typing into it.
  - 2. The app never deletes a block on a locked page, whatever key the user presses.
  - 3. The app never moves a block on a locked page, on the rule in DSG-12200.
  - 4. A user who presses a key on a locked page sees nothing happen and the app never shows a line saying why.
  - 5. The app keeps the block selected so the user can read it and the app never clears the selection on the lock.
  - 6. A locked page's block can still be copied and the copy lands on an unlocked page as a new block, on the rule in DSG-13100.
  - 7. The app never turns a copy on a locked page into an edit of that page.
- **Data:** none beyond pages.locked.
- **API and events:** none.
- **UI:** the page body; states: block selected, locked, copy offered.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-13800, DSG-12200, DSG-13100.
- **Acceptance:**
  - [ ] No cursor.
  - [ ] No deletion.
  - [ ] No move.
  - [ ] Nothing said.
  - [ ] Copy still works.
- **Test plan:** unit (edit guard on a locked page), UI (key handling), manual script (select a block, lock the page, press delete).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock and no edit guard exist at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13802 A locked page opened from a link

- **Parent / sub-features:** child of DSG-13800, children DSG-13802.1 (the open), DSG-13802.2 (the words), DSG-13802.3 (limits)
- **What it does:** Opens a locked page from a link in another app and shows it read only, without asking the user to unlock it first.
- **Rules and edge cases:**
  - 1. A locked page opened from a link opens at once and the app never holds the page back for an unlock step.
  - 2. The app shows the page read only and the app never shows an edit control on it.
  - 3. The app never shows a line saying the page is locked when the user only wants to read it.
  - 4. A link to a block on a locked page scrolls to that block and the app never opens the block for editing.
  - 5. The app never unlocks the page because it was opened from a link.
  - 6. A page whose link is opened while the app is offline opens from what the app holds and keeps the lock.
  - 7. The app never asks the user to sign in again to read a locked page.
- **Data:** none.
- **API and events:** GET `/api/pages/:id` returns `locked` with the page.
- **UI:** the page body; states: read only, offline, block target.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-13800, DSG-13801.
- **Acceptance:**
  - [ ] Opens without an unlock step.
  - [ ] No edit control.
  - [ ] No lock line.
  - [ ] Block link scrolls.
  - [ ] Offline open keeps the lock.
- **Test plan:** handler test (GET returns locked), UI (link open), manual script (open a locked page from another app).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13803 A page unlocked again

- **Parent / sub-features:** child of DSG-13800, children DSG-13803.1 (the unlock), DSG-13803.2 (the page), DSG-13803.3 (limits)
- **What it does:** Puts a page back to editable when the user unlocks it, with the page exactly as they left it.
- **Rules and edge cases:**
  - 1. A page unlocked again takes edits at once and the app never asks the user to reload the page.
  - 2. The app keeps every block as it stood while the page was locked and the app never re-lays the page out on an unlock.
  - 3. An unlock made while offline is kept and the app sends it when the page is back online.
  - 4. The app never unlocks a page because the app was updated or reopened.
  - 5. The app never unlocks another page when the user unlocks one.
  - 6. The app never shows a line after an unlock.
  - 7. A page unlocked twice in a row keeps one state and the app never sends two unlocks.
- **Data:** pages.locked, migration 040.
- **API and events:** PATCH `/api/pages/:id` with `locked: false`.
- **UI:** the page menu lock entry; states: unlocked, queued offline.
- **Repo placement:** core page module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13800.
- **Acceptance:**
  - [ ] Editable at once.
  - [ ] Blocks unchanged.
  - [ ] Offline unlock kept.
  - [ ] Survives an app update.
  - [ ] One unlock sent.
- **Test plan:** unit (unlock round trip), handler test (PATCH twice), manual script (unlock offline, then go online).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13804 What a locked page never does

- **Parent / sub-features:** child of DSG-13800, children DSG-13804.1 (no secret), DSG-13804.2 (no sharing), DSG-13804.3 (limits)
- **What it does:** Keeps a lock from reading as a secret or as a share, so nobody thinks a locked page is hidden from other people.
- **Rules and edge cases:**
  - 1. A lock never hides a page from another person who can already open it and the app never presents a lock as privacy.
  - 2. The app never asks for a password, a code or a confirmation to unlock a page.
  - 3. The app never shares a page because it is locked and never treats a lock as a share.
  - 4. The app never reports a lock to anyone.
  - 5. The app never counts locked pages.
  - 6. A lock never stops a page from being printed, exported or backed up, on the rule in DSG-9500.
  - 7. The help states in one sentence that a lock stops edits and does not hide the page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-13800, DSG-9500.
- **Acceptance:**
  - [ ] Not presented as privacy.
  - [ ] No password.
  - [ ] Nothing reported.
  - [ ] Print and backup still work.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (lock a page, print it), check no share path reads the lock.
- **Sources:** our design.
- **Baseline:** `[ ]` no lock exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
