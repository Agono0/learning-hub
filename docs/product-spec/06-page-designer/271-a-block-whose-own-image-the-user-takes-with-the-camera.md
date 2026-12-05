# 06.271 Page designer: a block whose own image the user takes with the camera

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Several pictures in one block is DSG-17200, the check before sharing is DSG-4500, and picture files live in `packages/db/src/repos/images.ts`.

### DSG-27100 A block whose own image the user takes with the camera

- **Parent / sub-features:** child of DSG-17200, children DSG-27100.1 (the shot), DSG-27100.2 (the user), DSG-27100.3 (limits)
- **What it does:** Puts a picture the user takes into the block they chose, and never keeps the shot on the phone without their word.
- **Rules and edge cases:**
  - 1. A picture taken from a block goes into that block, on the rule in DSG-17200.
  - 2. The app never keeps a copy of the shot in the phone's own gallery without the user saying so, on the rule in DSG-27104.
  - 3. A user who takes a shot sees it in the block before saving, on the rule in DSG-27100.
  - 4. The app never saves a shot the user discards, on the rule in DSG-27104.
  - 5. A picture taken into a block keeps the phone's own file size, on the rule in `packages/db/src/repos/images.ts`.
  - 6. The app never sends a shot anywhere before the page is saved, on the rule in DSG-27104.
  - 7. A user who takes a shot in a page a guest will see is warned when the picture holds a face or a paper, on the rule in DSG-4500.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block; states: camera open, shot taken.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own picture.
- **Dependencies:** DSG-17200.
- **Acceptance:**
  - [ ] Shot in the block.
  - [ ] Nothing kept in the gallery.
  - [ ] Preview before saving.
  - [ ] Discard works.
  - [ ] Guest warning on a face or paper.
- **Test plan:** unit (shot path), manual script (take a picture into a block and check the phone's gallery).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a block's own picture at commit 37105ab and no rule covers a picture taken with the camera.
- **Arabic and RTL:** The shot keeps the direction it was taken in, and a page in a right to left layout shows it unmirrored.

### DSG-27101 A picture the user takes twice

- **Parent / sub-features:** child of DSG-27100, children DSG-27101.1 (the second shot), DSG-27101.2 (the user), DSG-27101.3 (limits)
- **What it does:** Replaces a block's picture with a second shot the user takes, and never keeps both in one block without their word.
- **Rules and edge cases:**
  - 1. A second shot replaces the first in the block, on the rule in DSG-27100.
  - 2. The app never keeps both shots in one block unless the user asks for a set, on the rule in DSG-27104.
  - 3. A user who takes a second shot sees the first one gone from the block at once, on the rule in DSG-27101.
  - 4. The app never deletes the first shot from the phone's own gallery, on the rule in DSG-27101.
  - 5. A user who undoes the second shot gets the first back in the block, on the rule in DSG-27100.
  - 6. The app never counts the second shot as a new block, on the rule in DSG-27104.
  - 7. A user who adds both shots as a set sees them in the order they took them, on the rule in DSG-17200.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block; states: second shot.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own picture.
- **Dependencies:** DSG-27100.
- **Acceptance:**
  - [ ] Second shot replaces.
  - [ ] One picture unless asked.
  - [ ] Gallery untouched.
  - [ ] Undo brings the first back.
  - [ ] Set keeps order.
- **Test plan:** unit (second shot path), manual script (take two shots into one block and undo the second).
- **Sources:** our design.
- **Baseline:** no rule covers a picture the user takes twice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27102 A shot the camera refuses

- **Parent / sub-features:** child of DSG-27100, children DSG-27102.1 (the refusal), DSG-27102.2 (the user), DSG-27102.3 (limits)
- **What it does:** Tells a user plainly when the phone's own camera will not open, and never leaves the block in a broken state.
- **Rules and edge cases:**
  - 1. A camera the phone refuses leaves the block as it was with a plain line, on the rule in DSG-27100.
  - 2. The app never leaves the block empty after a refused shot, on the rule in DSG-27104.
  - 3. A user who refuses the camera's own permission sees what to change, on the rule in DSG-27102.
  - 4. The app never asks for the camera's own permission twice in one visit, on the rule in DSG-27102.
  - 5. A user whose camera is busy in another app is told to come back, on the rule in DSG-27102.
  - 6. The app never counts a refused shot as a change to the page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who takes a picture from their own gallery instead sees it in the block, on the rule in DSG-27100.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block; states: camera refused.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own picture.
- **Dependencies:** DSG-27100.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] Block unchanged.
  - [ ] Permission path shown.
  - [ ] Asked once.
  - [ ] Gallery path works.
- **Test plan:** unit (refusal path), manual script (refuse camera permission and try a shot).
- **Sources:** our design.
- **Baseline:** no rule covers a shot the camera refuses at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27103 A picture taken into a page a guest will see

- **Parent / sub-features:** child of DSG-27100, children DSG-27103.1 (the guest), DSG-27103.2 (the user), DSG-27103.3 (limits)
- **What it does:** Warns a user before a shot goes into a shared page, and never publishes a picture the user has not seen.
- **Rules and edge cases:**
  - 1. A shot into a shared page is shown to the user before the page is shared again, on the rule in DSG-4500.
  - 2. The app never publishes a shot the user has not seen in the block, on the rule in DSG-27104.
  - 3. A user who takes a shot into a shared page sees that guests will see it, on the rule in DSG-27103.
  - 4. The app never shows a guest a shot the user deleted before sharing, on the rule in DSG-27103.
  - 5. A user who takes a shot of a screen with a name on it sees the check name it, on the rule in DSG-4500.
  - 6. The app never removes the warning once the user has seen it, on the rule in DSG-27103.
  - 7. A user who replaces a shot after sharing sees guests get the new one, on the rule in DSG-27100.
- **Data:** the block's own picture and the page's reach.
- **API and events:** none.
- **UI:** the page; states: shot in a shared page.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own picture.
- **Dependencies:** DSG-27100.
- **Acceptance:**
  - [ ] Warning before sharing.
  - [ ] Nothing published unseen.
  - [ ] Deleted shot hidden.
  - [ ] Names flagged.
  - [ ] New shot reaches guests.
- **Test plan:** unit (shared page path), manual script (take a shot into a shared page and open it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a picture taken into a page a guest will see at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27104 What taking a picture never changes

- **Parent / sub-features:** child of DSG-27100, children DSG-27104.1 (the limits), DSG-27104.2 (the user), DSG-27104.3 (limits)
- **What it does:** Keeps a shot a picture in one block, and never a change to the page's layout, the phone's own gallery, or another block.
- **Rules and edge cases:**
  - 1. A shot never changes the block's own place or size on the page, on the rule in DSG-27100.
  - 2. A shot never changes another block's own picture, on the rule in DSG-17200.
  - 3. A shot never changes the phone's own gallery without the user's word, on the rule in DSG-27104.
  - 4. A shot never changes the page's own cover picture, on the rule in DSG-27104.
  - 5. A shot never changes the page's own history beyond one entry, on the rule in `packages/db/src/repos/canvas.ts`.
  - 6. A shot never changes the page's own reach, on the rule in DSG-27103.
  - 7. A shot never changes the picture's own direction, on the rule in `packages/db/src/repos/images.ts`.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any shot.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own picture.
- **Dependencies:** DSG-27100.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Other blocks kept.
  - [ ] Gallery kept.
  - [ ] Cover kept.
  - [ ] Reach kept.
- **Test plan:** unit (no stored change beyond the picture), manual script (take a shot and compare the page and the gallery).
- **Sources:** our design.
- **Baseline:** no rule covers what taking a picture never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
