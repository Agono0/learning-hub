# 09.98 Shared sticky notes

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Stickies are short notes visible to every member of a page.

### COL-1010 Shared sticky note

- **Parent / sub-features:** parent COL-010, children COL-1010.1 to COL-1010.2
- **What it does:** A small colored note placed on a shared page that every member sees.
- **Rules and edge cases:**
  1. A sticky holds up to 280 characters of plain text (proposal).
  2. It stores page id, position as a block id plus offset, color index and author.
  3. The palette is 5 colors with enough contrast in both themes.
  4. Any editor can add a sticky; viewers see them.
  5. A page holds at most 100 stickies (proposal).
  6. A test asserts the 280 character cap.
- **Data:** sticky rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/stickies`.
- **UI:** a sticky card at the block margin.
- **Repo placement:** `packages/core/src/stickies/model.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Add works.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sticky exists.
- **Arabic and RTL:** Text direction is set per sticky from its first strong character.

### COL-1011 Sticky position and move

- **Parent / sub-features:** parent COL-1010, children COL-1011.1 to COL-1011.2
- **What it does:** States how a sticky stays near its text.
- **Rules and edge cases:**
  1. A sticky anchors to a block, not to pixels.
  2. If the block moves, the sticky moves with it.
  3. If the block is deleted, the sticky goes to the page top with an orphan mark.
  4. Dragging a sticky to another block re-anchors it.
  5. Two members moving one sticky merge as last writer wins.
  6. A test asserts the orphan mark.
- **Data:** none.
- **API and events:** `PATCH /api/stickies/:id`.
- **UI:** drag handles.
- **Repo placement:** `packages/core/src/stickies/anchor.ts` (new)
- **Dependencies:** COL-1010
- **Acceptance:**
  - [ ] Moves with block.
  - [ ] Orphan marked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No anchor rule exists.
- **Arabic and RTL:** The margin side flips in RTL pages.

### COL-1012 Sticky resolve and hide

- **Parent / sub-features:** parent COL-1010, children COL-1012.1 to COL-1012.2
- **What it does:** Lets members clear finished stickies.
- **Rules and edge cases:**
  1. Any editor can resolve a sticky.
  2. Resolved stickies are hidden by default and kept 30 days (proposal).
  3. A resolved sticky can be reopened by an editor.
  4. Hiding all stickies is a personal setting.
  5. Hiding never changes the page for others.
  6. A test asserts that hide is personal.
- **Data:** resolved flag; new migration, number assigned at implementation.
- **API and events:** `POST /api/stickies/:id/resolve`.
- **UI:** a resolve check and a show toggle.
- **Repo placement:** `packages/core/src/stickies/resolve.ts` (new)
- **Dependencies:** COL-1010
- **Acceptance:**
  - [ ] Resolve works.
  - [ ] Hide is personal.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No resolve state exists.
- **Arabic and RTL:** Toggle label is translated.

### COL-1013 Sticky edit history

- **Parent / sub-features:** parent COL-1010, children COL-1013.1 to COL-1013.2
- **What it does:** States what is kept when a sticky changes.
- **Rules and edge cases:**
  1. Each edit keeps the previous text for 30 days (proposal).
  2. Only the author sees earlier texts.
  3. An owner can see them for moderation.
  4. Deleting a sticky keeps a tombstone for sync.
  5. The tombstone holds no text after 30 days.
  6. A test asserts that the text is cleared.
- **Data:** none.
- **API and events:** none.
- **UI:** an earlier texts list.
- **Repo placement:** `packages/core/src/stickies/history.ts` (new)
- **Dependencies:** COL-1010
- **Acceptance:**
  - [ ] Author view works.
  - [ ] Text cleared.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sticky history exists.
- **Arabic and RTL:** Earlier texts keep their direction.

### COL-1014 Sticky sync and merge

- **Parent / sub-features:** parent COL-1010, children COL-1014.1 to COL-1014.2
- **What it does:** Merges stickies from many devices.
- **Rules and edge cases:**
  1. A sticky is a record keyed by id; fields merge per field by last writer.
  2. Text merges as one field, last writer wins.
  3. Offline adds queue and send on reconnect.
  4. A sticky on a block unknown to the device waits until the block arrives.
  5. The payload carries changed fields only.
  6. A test asserts the wait rule.
- **Data:** none.
- **API and events:** sticky ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/stickies/merge.ts` (new)
- **Dependencies:** COL-1010, COL-010
- **Acceptance:**
  - [ ] Per field merge.
  - [ ] Wait rule holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sticky merge exists.
- **Arabic and RTL:** None.

### COL-1015 Sticky moderation and young mode

- **Parent / sub-features:** parent COL-1010, children COL-1015.1 to COL-1015.2
- **What it does:** Limits stickies for young members.
- **Rules and edge cases:**
  1. Young members can add stickies only on pages where a teacher turned them on.
  2. Stickies pass the content safety filter in packages/core/src/online/index.ts before saving.
  3. A blocked sticky shows a plain refusal and is not stored.
  4. A teacher can delete any sticky.
  5. Each delete is logged in page history.
  6. A test asserts that blocked text is not stored.
- **Data:** page flag; new migration, number assigned at implementation.
- **API and events:** error code `sticky_blocked`.
- **UI:** a refusal note.
- **Repo placement:** `packages/core/src/stickies/policy.ts` (new)
- **Dependencies:** COL-1010
- **Acceptance:**
  - [ ] Filter runs.
  - [ ] Delete logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists in packages/core/src/online/index.ts; no sticky use of it.
- **Arabic and RTL:** Filter covers Arabic text.
