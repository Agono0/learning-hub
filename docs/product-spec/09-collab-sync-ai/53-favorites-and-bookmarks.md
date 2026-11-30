# 09.53 Favorites and bookmarks in shared content

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`user_settings`, notes, decks), COL-025 (comment permissions and visibility), COL-125 (search results the learner cannot act on), COL-214 (ownership in shared content). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member bookmarks pages and decks they come back to. A bookmark is personal but points at shared content, so access changes and moves need stating.

### COL-560 A personal bookmark

- **Parent / sub-features:** parent COL-125, children COL-560.1 to COL-560.3
- **What it does:** Lets a member bookmark a page, deck or comment thread.
- **Rules and edge cases:**
  1. A bookmark is visible only to its owner and stores the item id, kind and time.
  2. A member can hold at most 500 bookmarks (proposal).
  3. Bookmarking requires read access at that moment.
  4. Bookmarking the same item twice keeps one bookmark.
  5. A bookmark never notifies anyone and never shows in presence.
  6. A test asserts privacy, the dedupe and the cap.
- **Data:** bookmark rows; one new table, new migration, number assigned at implementation.
- **API and events:** `PUT /api/bookmarks/:kind/:id`; no new event.
- **UI:** a bookmark toggle on the item menu and a bookmarks list.
- **Repo placement:** `packages/core/src/bookmarks/model.ts` (new).
- **Dependencies:** COL-125, COL-025.
- **Acceptance:**
  - [ ] Bookmarks are private.
  - [ ] Duplicates collapse.
  - [ ] The cap holds.
  - [ ] No notification is sent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 500 cap is our proposal.
- **Baseline:** [ ] No bookmark model exists.
- **Arabic and RTL:** Item titles keep their own direction.

### COL-561 A bookmarked item the member lost access to

- **Parent / sub-features:** parent COL-560, children COL-561.1 to COL-561.2
- **What it does:** States how the list shows an item that became unreadable.
- **Rules and edge cases:**
  1. The row stays in the list and shows as unavailable, with no title.
  2. Opening it states that access ended, with no other detail.
  3. Regaining access restores the row with its title.
  4. A member can remove an unavailable row.
  5. The unavailable count is shown so the member knows the list is not complete.
  6. A test asserts that no title leaks and that regained access restores.
- **Data:** none.
- **API and events:** none.
- **UI:** an unavailable row style.
- **Repo placement:** `packages/core/src/bookmarks/access.ts` (new).
- **Dependencies:** COL-560, COL-121.
- **Acceptance:**
  - [ ] Unavailable rows show no title.
  - [ ] Opening states access ended.
  - [ ] Regained access restores.
  - [ ] Members can remove them.
- **Test plan:** unit tests per rule; a title leak test.
- **Sources:** none external.
- **Baseline:** [ ] No bookmarks exist, so no access rule exists.
- **Arabic and RTL:** The unavailable label is Arabic-ready.

### COL-562 A bookmarked item that moved or was deleted

- **Parent / sub-features:** parent COL-560, children COL-562.1 to COL-562.2
- **What it does:** States how bookmarks follow identity changes.
- **Rules and edge cases:**
  1. A bookmark follows the item id, so a rename or move changes nothing for the member (HIS-460, HIS-462).
  2. A move to a workspace the member is not in makes the row unavailable.
  3. A deleted item shows as in trash with days left while restorable (HIS-252).
  4. After final deletion the row shows as gone and is removed after 30 days (proposal).
  5. A copy of the item is a different item and has no bookmark.
  6. A test asserts the rename case and the trash state.
- **Data:** none.
- **API and events:** none.
- **UI:** trash and gone states on rows.
- **Repo placement:** `packages/core/src/bookmarks/identity.ts` (new).
- **Dependencies:** COL-560, HIS-252, HIS-462.
- **Acceptance:**
  - [ ] Renames do not break bookmarks.
  - [ ] Cross-workspace moves become unavailable.
  - [ ] Trash shows days left.
  - [ ] Gone rows clear after 30 days.
- **Test plan:** unit tests per state.
- **Sources:** none external; the 30-day clear is our proposal.
- **Baseline:** [ ] No bookmark identity rule exists.
- **Arabic and RTL:** Days left use Western digits.

### COL-563 Bookmarks across devices

- **Parent / sub-features:** parent COL-560, children COL-563.1 to COL-563.2
- **What it does:** States how bookmarks sync.
- **Rules and edge cases:**
  1. Bookmarks sync to all the member's devices as a set.
  2. Adding on two devices offline merges by union.
  3. A remove on one device and an add on another of the same item resolves to the later time (HIS-451).
  4. A signed-out device keeps bookmarks locally and offers the HIS-452 choice at sign-in.
  5. Bookmarks are in an account backup (HIS-050) and not in a workspace bundle (COL-440).
  6. A test asserts the union and the later-time rule.
- **Data:** none.
- **API and events:** sync path; no new event.
- **UI:** none.
- **Repo placement:** `packages/db/src/bookmarks-sync.ts` (new).
- **Dependencies:** COL-560, HIS-451, HIS-452, HIS-050.
- **Acceptance:**
  - [ ] Bookmarks sync.
  - [ ] Offline adds union.
  - [ ] Conflicts use the later time.
  - [ ] Backup includes them; bundles do not.
- **Test plan:** unit tests per rule; a two-device test.
- **Sources:** none external.
- **Baseline:** [ ] No bookmark sync exists.
- **Arabic and RTL:** None beyond item titles.

### COL-564 Organizing bookmarks

- **Parent / sub-features:** parent COL-560, children COL-564.1 to COL-564.2
- **What it does:** States how a member groups bookmarks.
- **Rules and edge cases:**
  1. A member can create up to 20 folders, one level deep (proposal).
  2. A bookmark sits in one folder or none.
  3. Deleting a folder moves its bookmarks to the top level.
  4. Folder names are 1 to 40 characters and need not be unique.
  5. The list sorts by folder, then by time added, newest first.
  6. A test asserts the one-level rule and the delete-moves-up rule.
- **Data:** folder rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/bookmark-folders`; no new event.
- **UI:** folders in the bookmarks list.
- **Repo placement:** `packages/core/src/bookmarks/folders.ts` (new).
- **Dependencies:** COL-560.
- **Acceptance:**
  - [ ] Folders are one level.
  - [ ] Delete keeps bookmarks.
  - [ ] Sorting is as stated.
  - [ ] The folder cap is 20.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits are our proposals.
- **Baseline:** [ ] No folders exist.
- **Arabic and RTL:** Folder names keep their own direction.

### COL-565 Bookmarks and the assistant

- **Parent / sub-features:** parent COL-560, children COL-565.1 to COL-565.2
- **What it does:** States whether the assistant can read a member's bookmarks.
- **Rules and edge cases:**
  1. The assistant can use the bookmark list only when the member asks about their bookmarks.
  2. It reads titles of items the member can still read, never unavailable rows.
  3. It never adds or removes bookmarks without the member confirming each one.
  4. Bookmarks are not part of default AI context (COL-100).
  5. AI off in the workspace blocks the feature for that workspace's items.
  6. A test asserts the ask-only rule and the confirm-each rule.
- **Data:** none.
- **API and events:** `POST /api/ai/ask` with `bookmark_context`; no new event.
- **UI:** none beyond the assistant panel.
- **Repo placement:** `packages/core/src/ai/bookmark-context.ts` (new).
- **Dependencies:** COL-560, COL-100, COL-134.
- **Acceptance:**
  - [ ] Bookmarks are read only on request.
  - [ ] Unavailable rows are excluded.
  - [ ] Changes need confirmation.
  - [ ] AI off blocks the feature.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No bookmark context exists.
- **Arabic and RTL:** Answers follow the question language.
