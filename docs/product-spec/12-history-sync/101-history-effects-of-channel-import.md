# 12.101 History effects of channel import

**Status:** reachable - `packages/core/src/share-channels/import.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-import.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-import.ts and packages/core/src/share-channels/import.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1070 Import leaves no receipt

- **Parent / sub-features:** parent HIS-1060, children HIS-1070.1 to HIS-1070.2
- **What it does:** States that imports are not logged.
- **Rules and edge cases:**
  1. The import returns counts to the caller and writes no log row.
  2. A later view cannot say when a channel was last imported.
  3. The cards keep a source key but no import time.
  4. A receipt is proposed, in line with HIS-180.
  5. The sync log (HIS-1010) records syncs, not imports.
  6. A test documents that no row is written.
- **Data:** none.
- **API and events:** importChannelDeck.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** HIS-1060
- **Acceptance:**
  - [ ] No log.
  - [ ] Counts only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function writes only cards and decks.
- **Arabic and RTL:** None.

### HIS-1071 A re-import after a member edit

- **Parent / sub-features:** parent HIS-1070, children HIS-1071.1 to HIS-1071.2
- **What it does:** States which text wins on a re-import.
- **Rules and edge cases:**
  1. The import reads the local content, so the member's edit is what is copied.
  2. A card changed by hand in the library is overwritten by the next import when it differs from the local copy.
  3. So library edits to an imported card are lost at the next import.
  4. Review state is kept.
  5. A warning for hand edited cards is proposed.
  6. A test asserts the overwrite.
- **Data:** cards.
- **API and events:** importChannelDeck.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** HIS-1070
- **Acceptance:**
  - [ ] Import wins.
  - [ ] State kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the update sets content from the draft when different.
- **Arabic and RTL:** None.

### HIS-1072 Removed items stay as cards

- **Parent / sub-features:** parent HIS-1070, children HIS-1072.1 to HIS-1072.2
- **What it does:** States what happens to an item the publisher removed.
- **Rules and edge cases:**
  1. The channel merge keeps a removed item locally.
  2. The import still sees it in the local list and keeps its card.
  3. No import step deletes a card.
  4. So a card lives on after the publisher drops it.
  5. A mark for removed by publisher is proposed.
  6. A test asserts that no delete runs.
- **Data:** cards.
- **API and events:** importChannelDeck.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** HIS-1070
- **Acceptance:**
  - [ ] Never deleted.
  - [ ] No mark.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function has no delete.
- **Arabic and RTL:** None.

### HIS-1073 Issues are returned, not stored

- **Parent / sub-features:** parent HIS-1070, children HIS-1073.1 to HIS-1073.2
- **What it does:** States where bad items are reported.
- **Rules and edge cases:**
  1. An item that fails the card or lesson shape is listed with its key and a message.
  2. The list goes back to the caller only.
  3. It is not stored, so a later view cannot show which items were skipped.
  4. The message joins path and text of each schema issue with semicolons.
  5. A stored skip list is proposed.
  6. A test asserts the message join.
- **Data:** issues.
- **API and events:** import functions.
- **UI:** issues list.
- **Repo placement:** `packages/core/src/share-channels/import.ts`
- **Dependencies:** HIS-1070
- **Acceptance:**
  - [ ] Caller only.
  - [ ] Joined text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] import.ts builds the messages.
- **Arabic and RTL:** Messages are English.

### HIS-1074 Due date of new cards

- **Parent / sub-features:** parent HIS-1070, children HIS-1074.1 to HIS-1074.2
- **What it does:** States when imported cards appear for review.
- **Rules and edge cases:**
  1. A new card is due at the import time.
  2. A caller may pass a time for tests.
  3. A large import makes many cards due at once.
  4. A spread over days is proposed.
  5. Updated cards keep their own due date.
  6. A test asserts the due value with a fixed time.
- **Data:** cards.
- **API and events:** importChannelDeck.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** HIS-1070
- **Acceptance:**
  - [ ] Due now.
  - [ ] Injectable time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] due comes from opts.now or the current time.
- **Arabic and RTL:** None.

### HIS-1075 Source tag on imported cards

- **Parent / sub-features:** parent HIS-1070, children HIS-1075.1 to HIS-1075.2
- **What it does:** States how imported cards are marked.
- **Rules and edge cases:**
  1. A new card has the source value channel.
  2. Its source key ties it to the channel and item.
  3. Tags come from the payload.
  4. The channel id is part of the key, so two channels cannot collide.
  5. Leaving a channel does not remove the cards or the marks.
  6. A test asserts the source and key.
- **Data:** cards.
- **API and events:** importChannelDeck.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** HIS-1070
- **Acceptance:**
  - [ ] Source channel.
  - [ ] Key per channel.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the insert sets source and sourceKey.
- **Arabic and RTL:** None.
