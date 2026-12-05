# 12.78 History of AI chats

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against COL-041 and packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Chats link to pages and never copy them.

### HIS-840 History of AI chats

- **Parent / sub-features:** parent HIS-001, children HIS-840.1 to HIS-840.2
- **What it does:** Keeps a member's AI chats as a list they can reopen.
- **Rules and edge cases:**
  1. A chat is a list of messages with page links, not page copies.
  2. The list shows the last 200 chats (proposal).
  3. A chat title comes from the first question and can be renamed.
  4. Chats are private to the member by default.
  5. Deleting a chat deletes its messages.
  6. A test asserts that deleting a chat deletes messages.
- **Data:** chat rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `GET /api/ai/chats`.
- **UI:** a chat list.
- **Repo placement:** `packages/core/src/history/ai-chats.ts` (new)
- **Dependencies:** HIS-001, COL-041
- **Acceptance:**
  - [ ] List shows.
  - [ ] Delete works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No AI chat history exists; COL-041 covers chat about pages.
- **Arabic and RTL:** Titles keep their own direction.

### HIS-841 Chat retention

- **Parent / sub-features:** parent HIS-840, children HIS-841.1 to HIS-841.2
- **What it does:** States how long chats are kept.
- **Rules and edge cases:**
  1. Chats are kept 90 days after the last message by default (proposal).
  2. A member can set 30, 90 or 365 days.
  3. A workspace owner can set a maximum.
  4. Expiry deletes messages and keeps a count.
  5. Pinned chats do not expire.
  6. A test asserts that pinned chats do not expire.
- **Data:** retention setting; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a retention setting.
- **Repo placement:** `packages/core/src/history/ai-chat-retention.ts` (new)
- **Dependencies:** HIS-840
- **Acceptance:**
  - [ ] Expiry runs.
  - [ ] Pin exempt.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No retention exists.
- **Arabic and RTL:** Numbers use the locale.

### HIS-842 Chat and page changes

- **Parent / sub-features:** parent HIS-840, children HIS-842.1 to HIS-842.2
- **What it does:** Handles pages that change after a chat.
- **Rules and edge cases:**
  1. A message links to the page version it used.
  2. Opening the link shows that version read only if it still exists.
  3. If pruned, the link shows the current page with a changed note.
  4. A deleted page shows as removed.
  5. Page content is never copied into the chat store.
  6. A test asserts that content is not copied.
- **Data:** version id on messages; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a version note.
- **Repo placement:** `packages/core/src/history/ai-chat-links.ts` (new)
- **Dependencies:** HIS-840
- **Acceptance:**
  - [ ] Link works.
  - [ ] No copy.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No link rule exists.
- **Arabic and RTL:** Note text is translated.

### HIS-843 Chat search

- **Parent / sub-features:** parent HIS-840, children HIS-843.1 to HIS-843.2
- **What it does:** Finds past chats.
- **Rules and edge cases:**
  1. Search covers titles and messages of the member's own chats.
  2. Search is local when offline.
  3. Results cap at 50 (proposal).
  4. Results never include other members' chats.
  5. Deleted chats do not appear.
  6. A test asserts that other members' chats are excluded.
- **Data:** none.
- **API and events:** none.
- **UI:** a search field.
- **Repo placement:** `packages/core/src/history/ai-chat-search.ts` (new)
- **Dependencies:** HIS-840
- **Acceptance:**
  - [ ] Own only.
  - [ ] Offline works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No chat search exists.
- **Arabic and RTL:** Arabic matching ignores diacritics.

### HIS-844 Chat sync

- **Parent / sub-features:** parent HIS-840, children HIS-844.1 to HIS-844.2
- **What it does:** States how chats move between devices.
- **Rules and edge cases:**
  1. Messages are append only and merge by id and time.
  2. A rename merges by last writer.
  3. A delete is a tombstone that wins over later appends from other devices.
  4. Offline messages queue and send in order.
  5. A chat over 2,000 messages stops syncing older ones to small devices (proposal).
  6. A test asserts that delete wins.
- **Data:** none.
- **API and events:** chat ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/ai-chat-sync.ts` (new)
- **Dependencies:** HIS-840
- **Acceptance:**
  - [ ] Append merge.
  - [ ] Delete wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No chat sync exists.
- **Arabic and RTL:** None.

### HIS-845 Chat export and data request

- **Parent / sub-features:** parent HIS-840, children HIS-845.1 to HIS-845.2
- **What it does:** States what leaves the app.
- **Rules and edge cases:**
  1. A member can export their chats as a file.
  2. Export holds text, times and page titles, no page content.
  3. A data request includes chats.
  4. Shared chats export only the member's own messages.
  5. Export is logged.
  6. A test asserts that page content is excluded.
- **Data:** none.
- **API and events:** `GET /api/ai/chats/export`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/history/ai-chat-export.ts` (new)
- **Dependencies:** HIS-840
- **Acceptance:**
  - [ ] Scope right.
  - [ ] Logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No chat export exists.
- **Arabic and RTL:** Digits stay Latin in the file.
