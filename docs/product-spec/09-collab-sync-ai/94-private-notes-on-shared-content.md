# 09.94 Private notes on shared content

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` and COL-025 (comment permissions and visibility). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member keeps a note on a shared card or page that nobody else can see. This differs from a comment, which the group sees.

### COL-970 A private note

- **Parent / sub-features:** parent COL-025, children COL-970.1 to COL-970.2
- **What it does:** A note attached to a card or block, visible only to its author.
- **Rules and edge cases:**
  1. A note is at most 2,000 characters (proposal).
  2. A member has at most 1 note per card or block and at most 5,000 notes per workspace (proposal).
  3. Only the author can read, edit or delete it.
  4. Owners cannot read private notes.
  5. The note is attached by item id and survives edits to the item text.
  6. A test asserts that owners cannot read notes.
- **Data:** note rows with author, item id and text; new migration, number assigned at implementation.
- **API and events:** `PUT /api/items/:id/my-note`.
- **UI:** a note field in the item menu.
- **Repo placement:** `packages/core/src/notes/private.ts` (new).
- **Dependencies:** COL-025
- **Acceptance:**
  - [ ] Author only.
  - [ ] Caps hold.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No private note exists.
- **Arabic and RTL:** The note keeps its own direction.

### COL-971 Notes and permissions

- **Parent / sub-features:** parent COL-970, children COL-971.1 to COL-971.2
- **What it does:** States what happens when access changes.
- **Rules and edge cases:**
  1. A member who loses read access to an item can no longer see their note on it, but keeps the note for 30 days (proposal).
  2. Regaining access restores the view.
  3. After 30 days the note is deleted.
  4. A member leaving a workspace gets a chance to export their notes first.
  5. A demoted member keeps notes on items they can still read.
  6. A test asserts the 30-day rule.
- **Data:** none.
- **API and events:** none.
- **UI:** an export prompt on leaving.
- **Repo placement:** `packages/core/src/notes/access.ts` (new).
- **Dependencies:** COL-970, COL-330
- **Acceptance:**
  - [ ] 30 days kept.
  - [ ] Export on leave.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No note access rule exists.
- **Arabic and RTL:** None.

### COL-972 Notes and sharing

- **Parent / sub-features:** parent COL-970, children COL-972.1 to COL-972.2
- **What it does:** States what never travels.
- **Rules and edge cases:**
  1. A shared deck, link, copy, export or bundle never carries private notes of others.
  2. A member's own export carries their notes when they choose.
  3. A copy made by the author carries the note only when the author chooses.
  4. Notes never appear in search results of other members.
  5. Notes never count in group totals.
  6. A test asserts that bundles carry no notes.
- **Data:** none.
- **API and events:** none.
- **UI:** an include notes option on own export.
- **Repo placement:** `packages/core/src/notes/portability.ts` (new).
- **Dependencies:** COL-970, COL-441
- **Acceptance:**
  - [ ] No leaks.
  - [ ] Own export opt-in.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No note portability rule exists.
- **Arabic and RTL:** None.

### COL-973 Search and review

- **Parent / sub-features:** parent COL-970, children COL-973.1 to COL-973.2
- **What it does:** States use in study and search.
- **Rules and edge cases:**
  1. A member can search their own notes.
  2. A note shows under the card in study when the member turns that on.
  3. The note never changes the card's schedule.
  4. A note on a card that is moved keeps its link by card id (HIS-533).
  5. A card deleted for good deletes its notes.
  6. A test asserts that notes do not change schedules.
- **Data:** none.
- **API and events:** none.
- **UI:** a show notes toggle.
- **Repo placement:** `packages/core/src/notes/study.ts` (new).
- **Dependencies:** COL-970, HIS-533
- **Acceptance:**
  - [ ] Own search.
  - [ ] No schedule effect.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No note study rule exists.
- **Arabic and RTL:** Search ignores Arabic diacritics.

### COL-974 Notes from the assistant

- **Parent / sub-features:** parent COL-970, children COL-974.1 to COL-974.2
- **What it does:** States the assistant boundary.
- **Rules and edge cases:**
  1. The assistant can read a member's own notes only when that member includes them in a request (COL-100).
  2. A reply from the assistant is never stored as a note unless the member saves it.
  3. Notes are not used to train or tune anything.
  4. Saved text is labeled machine written (COL-721).
  5. No note text goes to a model outside the allowed list (COL-103).
  6. A test asserts that notes are included only on request.
- **Data:** none.
- **API and events:** none.
- **UI:** an include my notes option.
- **Repo placement:** `packages/core/src/notes/assistant.ts` (new).
- **Dependencies:** COL-970, COL-100, COL-103, COL-721
- **Acceptance:**
  - [ ] Opt-in per request.
  - [ ] Label kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No note and assistant rule exists.
- **Arabic and RTL:** None.

### COL-975 Limits and safety

- **Parent / sub-features:** parent COL-970, children COL-975.1 to COL-975.2
- **What it does:** States caps and checks.
- **Rules and edge cases:**
  1. Per workspace caps are shown before they are hit (COL-243).
  2. Content safety filtering is not applied to private notes because nobody else reads them.
  3. Notes are excluded from moderation queues.
  4. A note that looks like a password is not flagged or read by us.
  5. Notes count toward the member's storage, not the workspace's.
  6. A test asserts that notes are excluded from moderation.
- **Data:** none.
- **API and events:** none.
- **UI:** a limit message.
- **Repo placement:** `packages/core/src/notes/limits.ts` (new).
- **Dependencies:** COL-970, COL-243
- **Acceptance:**
  - [ ] Caps shown.
  - [ ] No moderation access.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No note limits exist.
- **Arabic and RTL:** The message is Arabic-ready.
