# 06.270 Page designer: a page the user opens on a phone held sideways

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page with the keyboard open is DSG-22600, block level design controls are DSG-15000, and page styles come from `apps/web/app/globals.css`.

### DSG-27000 A page the user opens on a phone held sideways

- **Parent / sub-features:** child of DSG-15000, children DSG-27000.1 (the turn), DSG-27000.2 (the user), DSG-27000.3 (limits)
- **What it does:** Shows a page in the wider space a sideways phone gives, and never hides blocks the user can see upright.
- **Rules and edge cases:**
  - 1. A page opened sideways uses the wider space for the blocks it already has, on the rule in `apps/web/app/globals.css`.
  - 2. The app never hides a block because the phone is sideways, on the rule in DSG-27004.
  - 3. A user who turns the phone sees the same page without losing their place, on the rule in DSG-27000.
  - 4. The app never reflows the page's own blocks into another order for the wider space, on the rule in DSG-15000.
  - 5. A page with two columns side by side shows both when sideways, on the rule in DSG-27000.
  - 6. The app never sets the page's own direction from the phone's own turn, on the rule in DSG-27004.
  - 7. A user who turns back sees the page as it was before the turn, on the rule in DSG-27000.
- **Data:** the page's own blocks and their place.
- **API and events:** none.
- **UI:** the page; states: phone sideways.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-15000.
- **Acceptance:**
  - [ ] Wider space used.
  - [ ] No block hidden.
  - [ ] Place kept.
  - [ ] Order kept.
  - [ ] Back as before.
- **Test plan:** unit (sideways path), manual script (open a page and turn the phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's own layout at commit 37105ab and no rule covers a sideways phone.
- **Arabic and RTL:** The wider space keeps the page's own direction, and a right to left page still starts from the right when the phone turns.

### DSG-27001 A block that changes shape when the phone turns

- **Parent / sub-features:** child of DSG-27000, children DSG-27001.1 (the shape), DSG-27001.2 (the user), DSG-27001.3 (limits)
- **What it does:** Gives a block the shape its own settings ask for in the wider space, and never changes the settings themselves.
- **Rules and edge cases:**
  - 1. A block follows its own width settings in the wider space, on the rule in DSG-15000.
  - 2. The app never writes the sideways shape back into the block's own settings, on the rule in DSG-27004.
  - 3. A user who turns the phone sees a picture block grow to its own column, on the rule in DSG-27001.
  - 4. The app never crops a picture differently because the phone turned, on the rule in DSG-27001.
  - 5. A block set to a fixed width keeps that width when sideways, on the rule in DSG-15000.
  - 6. The app never counts the sideways shape as a change to the page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who turns back sees each block in its upright shape, on the rule in DSG-27000.
- **Data:** the block's own width settings.
- **API and events:** none.
- **UI:** the page; states: block in the wider space.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-27000.
- **Acceptance:**
  - [ ] Shape follows settings.
  - [ ] Nothing written back.
  - [ ] No new crop.
  - [ ] Fixed widths kept.
  - [ ] Upright shape back.
- **Test plan:** unit (shape path), manual script (turn a phone with a picture block and a fixed width block).
- **Sources:** our design.
- **Baseline:** no rule covers a block that changes shape when the phone turns at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27002 A page turned sideways mid edit

- **Parent / sub-features:** child of DSG-27000, children DSG-27002.1 (the turn mid edit), DSG-27002.2 (the user), DSG-27002.3 (limits)
- **What it does:** Keeps the user's own place and cursor when they turn the phone while typing, and never commits a half typed word.
- **Rules and edge cases:**
  - 1. A turn mid edit keeps the cursor where it was, on the rule in DSG-27000.
  - 2. The app never commits a half typed word because the phone turned, on the rule in DSG-27004.
  - 3. A user who turns while selecting text keeps the selection, on the rule in DSG-27002.
  - 4. The app never closes the keyboard because the phone turned, on the rule in DSG-27002.
  - 5. A user who turns twice sees the same cursor in the same block, on the rule in DSG-27000.
  - 6. The app never counts a turn as an edit in the page's history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who turns while a block is dragged drops it where they let go, on the rule in DSG-27002.
- **Data:** the block's own text and the cursor.
- **API and events:** none.
- **UI:** the page; states: turn mid edit.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-27000.
- **Acceptance:**
  - [ ] Cursor kept.
  - [ ] No half word committed.
  - [ ] Selection kept.
  - [ ] Keyboard stays.
  - [ ] No history entry.
- **Test plan:** unit (mid edit path), manual script (type a word, turn the phone mid word).
- **Sources:** our design.
- **Baseline:** no rule covers a page turned sideways mid edit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27003 A page sideways with the keyboard open

- **Parent / sub-features:** child of DSG-27000, children DSG-27003.1 (the overlap), DSG-27003.2 (the user), DSG-27003.3 (limits)
- **What it does:** Keeps the block the user is typing in above the keyboard when the phone is sideways, and never hides the line they are on.
- **Rules and edge cases:**
  - 1. A sideways page keeps the block being typed in above the keyboard, on the rule in DSG-22600.
  - 2. The app never hides the line the cursor is on behind the keyboard, on the rule in DSG-27004.
  - 3. A user who types in a long block sees the page scroll as the cursor moves down, on the rule in DSG-27003.
  - 4. The app never scrolls the page sideways to fit the keyboard, on the rule in DSG-27003.
  - 5. A user who closes the keyboard sees the page return to the space it had, on the rule in DSG-27000.
  - 6. The app never changes the page's own width because the keyboard opened, on the rule in `apps/web/app/globals.css`.
  - 7. A user who types in a block at the bottom of the page keeps the block visible, on the rule in DSG-27003.
- **Data:** the page's own blocks and the cursor.
- **API and events:** none.
- **UI:** the page; states: sideways with keyboard.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-27000.
- **Acceptance:**
  - [ ] Typed line visible.
  - [ ] Page scrolls down.
  - [ ] No sideways scroll.
  - [ ] Space returns.
  - [ ] Bottom block visible.
- **Test plan:** unit (keyboard path), manual script (type in a bottom block with the phone sideways).
- **Sources:** our design.
- **Baseline:** no rule covers a page sideways with the keyboard open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27004 What turning a phone sideways never changes

- **Parent / sub-features:** child of DSG-27000, children DSG-27004.1 (the limits), DSG-27004.2 (the user), DSG-27004.3 (limits)
- **What it does:** Keeps a turn a change to how the page is shown, and never a change to the page's own blocks, their order, or what a guest sees.
- **Rules and edge cases:**
  - 1. A turn never changes the page's own blocks or their order, on the rule in DSG-15000.
  - 2. A turn never changes a block's own width settings, on the rule in DSG-27001.
  - 3. A turn never changes what a guest sees on their own phone, on the rule in DSG-27000.
  - 4. A turn never changes the page's own direction, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. A turn never changes the page's own history, on the rule in DSG-27004.
  - 6. A turn never changes the page's own title or its cover, on the rule in DSG-27000.
  - 7. A turn never changes the phone's own rotation setting, on the rule in DSG-27004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any turn.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-27000.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Settings kept.
  - [ ] Guest view kept.
  - [ ] Direction kept.
  - [ ] Rotation setting kept.
- **Test plan:** unit (no stored change), manual script (turn the phone twice and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what turning a phone sideways never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
