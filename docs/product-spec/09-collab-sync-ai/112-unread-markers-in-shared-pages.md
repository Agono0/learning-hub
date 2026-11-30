# 09.112 Unread markers in shared pages

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Seen state is private.

### COL-1150 Unread marker on a page

- **Parent / sub-features:** parent COL-010, children COL-1150.1 to COL-1150.2
- **What it does:** Shows a member what changed since they last looked.
- **Rules and edge cases:**
  1. A page remembers the last version each member saw.
  2. Blocks changed by others since then get a thin marker.
  3. The member's own edits never mark blocks.
  4. Opening the page for 5 seconds counts as seen (proposal).
  5. A member can mark a page unread again.
  6. A test asserts that own edits never mark.
- **Data:** seen version per member and page; new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/seen`.
- **UI:** a marker bar at the block edge.
- **Repo placement:** `packages/core/src/unread/model.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Markers right.
  - [ ] Own edits skipped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No unread state exists.
- **Arabic and RTL:** The marker sits on the logical start edge.

### COL-1151 Unread count in lists

- **Parent / sub-features:** parent COL-1150, children COL-1151.1 to COL-1151.2
- **What it does:** Shows counts in page lists.
- **Rules and edge cases:**
  1. A list row shows the number of changed blocks, capped at 99 plus.
  2. Pages with no changes show nothing.
  3. The count excludes the member's own edits.
  4. Counts update within 10 seconds of a change.
  5. Muted pages show a dot instead of a number.
  6. A test asserts the 99 plus cap.
- **Data:** none.
- **API and events:** none.
- **UI:** a count badge.
- **Repo placement:** `packages/core/src/unread/count.ts` (new)
- **Dependencies:** COL-1150
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Muted shows dot.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No unread count exists.
- **Arabic and RTL:** Digits follow the locale.

### COL-1152 Jump to next change

- **Parent / sub-features:** parent COL-1150, children COL-1152.1 to COL-1152.2
- **What it does:** Lets a member move between changes.
- **Rules and edge cases:**
  1. Next and previous change actions move the view to the next marked block.
  2. Order is document order.
  3. The action wraps with a note at the end.
  4. A keyboard shortcut is provided.
  5. Jumping marks the block seen.
  6. A test asserts document order.
- **Data:** none.
- **API and events:** none.
- **UI:** next and previous buttons.
- **Repo placement:** `packages/core/src/unread/jump.ts` (new)
- **Dependencies:** COL-1150
- **Acceptance:**
  - [ ] Order right.
  - [ ] Jump marks seen.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No jump exists.
- **Arabic and RTL:** Previous and next swap sides in RTL.

### COL-1153 Unread and large changes

- **Parent / sub-features:** parent COL-1150, children COL-1153.1 to COL-1153.2
- **What it does:** Handles pages with huge changes.
- **Rules and edge cases:**
  1. If more than 500 blocks changed, the marker turns into one banner (proposal).
  2. The banner offers Show changes and Mark all seen.
  3. Show changes opens the compare view from HIS-743.
  4. Mark all seen needs one tap.
  5. The banner never blocks editing.
  6. A test asserts the 500 block switch.
- **Data:** none.
- **API and events:** none.
- **UI:** a banner.
- **Repo placement:** `packages/core/src/unread/large.ts` (new)
- **Dependencies:** COL-1150, HIS-743
- **Acceptance:**
  - [ ] Switch holds.
  - [ ] Banner not blocking.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No large change rule exists.
- **Arabic and RTL:** Banner text is translated.

### COL-1154 Unread privacy

- **Parent / sub-features:** parent COL-1150, children COL-1154.1 to COL-1154.2
- **What it does:** States who can see read state.
- **Rules and edge cases:**
  1. Seen versions are private to the member.
  2. No read receipts are shown to others.
  3. A page owner cannot see who saw what.
  4. Seen state is deleted with the member's access.
  5. Seen state is not exported.
  6. A test asserts that owners cannot read seen state.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/unread/privacy.ts` (new)
- **Dependencies:** COL-1150
- **Acceptance:**
  - [ ] Private.
  - [ ] Deleted with access.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No unread privacy exists.
- **Arabic and RTL:** None.

### COL-1155 Unread and young mode

- **Parent / sub-features:** parent COL-1150, children COL-1155.1 to COL-1155.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members see markers but never counts above 9.
  2. Teachers see no individual seen state.
  3. A teacher can send a reminder to the whole class.
  4. Reminders respect quiet hours.
  5. Counts above 9 show as 9 plus.
  6. A test asserts the 9 plus cap for young members.
- **Data:** none.
- **API and events:** none.
- **UI:** a capped badge.
- **Repo placement:** `packages/core/src/unread/young.ts` (new)
- **Dependencies:** COL-1150
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] No individual state.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young unread rule exists.
- **Arabic and RTL:** Digits follow the locale.
