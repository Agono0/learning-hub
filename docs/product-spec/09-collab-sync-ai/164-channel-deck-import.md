# 09.164 Channel deck import

**Status:** reachable - `packages/core/src/share-channels/import.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-import.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-import.ts and packages/core/src/share-channels/import.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1670 Which content is imported

- **Parent / sub-features:** parent COL-1650, children COL-1670.1 to COL-1670.2
- **What it does:** States what an import copies.
- **Rules and edge cases:**
  1. The import takes the learner's local content, not the publisher's original.
  2. So the member's own edits to an item are in the imported card.
  3. Learner made items are included, keyed local: and their position.
  4. An item that does not parse as a card payload is reported in an issues list and is not imported.
  5. Nothing is dropped silently.
  6. A test asserts the issue for a bad item and the edit in the card.
- **Data:** local items.
- **API and events:** channelItemsToDeckCards.
- **UI:** drafts and issues.
- **Repo placement:** `packages/core/src/share-channels/import.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] Local copy.
  - [ ] Issues listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] import.ts maps localContent and records issues.
- **Arabic and RTL:** None.

### COL-1671 Deck import refusals

- **Parent / sub-features:** parent COL-1670, children COL-1671.1 to COL-1671.2
- **What it does:** States when the deck import returns ok false.
- **Rules and edge cases:**
  1. No subscription: no local subscription for this channel.
  2. A subscription whose content type is not deck: channel is a TYPE, not a deck.
  3. No item parses as a card: no importable card items, with the issues list.
  4. The checks run in that order.
  5. None of them writes anything.
  6. A test asserts the three texts.
- **Data:** none.
- **API and events:** importChannelDeck.
- **UI:** error text.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1670
- **Acceptance:**
  - [ ] Three refusals.
  - [ ] No writes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] importChannelDeck returns these errors.
- **Arabic and RTL:** None.

### COL-1672 Cards upsert by source key

- **Parent / sub-features:** parent COL-1670, children COL-1672.1 to COL-1672.2
- **What it does:** States how a card is created or updated.
- **Rules and edge cases:**
  1. The source key is channel:, the channel id, a slash and the item key.
  2. A card with that key is updated only when its front or back text changed.
  3. An update touches content and tags only, so due date and review state stay.
  4. A new item makes a basic card with source channel, due now.
  5. The result counts created and updated; an unchanged card counts as neither.
  6. A test asserts that an unchanged re-import gives 0 and 0.
- **Data:** cards.
- **API and events:** importChannelDeck.
- **UI:** created, updated.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1670
- **Acceptance:**
  - [ ] Key per item.
  - [ ] State kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the loop in importChannelDeck does this.
- **Arabic and RTL:** None.

### COL-1673 The hint is not imported

- **Parent / sub-features:** parent COL-1670, children COL-1673.1 to COL-1673.2
- **What it does:** States a field loss in the deck import.
- **Rules and edge cases:**
  1. A card payload may carry a hint.
  2. The draft carries the hint.
  3. The saved card content has only front and back.
  4. So a hint typed by the publisher never reaches the card.
  5. Saving the hint is proposed.
  6. A test documents that a hinted item imports with no hint.
- **Data:** cards.
- **API and events:** importChannelDeck.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1670
- **Acceptance:**
  - [ ] Hint in draft.
  - [ ] Not saved.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] content is built from front and back only.
- **Arabic and RTL:** None.

### COL-1674 Deck name and a retitled channel

- **Parent / sub-features:** parent COL-1670, children COL-1674.1 to COL-1674.2
- **What it does:** States how the deck is chosen.
- **Rules and edge cases:**
  1. The deck name is the channel title, or Channel and the id when the title is empty.
  2. The deck is found or created by that name with the antenna emoji.
  3. If the publisher retitles the channel, a new deck is created for new cards.
  4. Existing cards are found by source key and stay in the old deck.
  5. So one channel can spread across two decks (proposal: move cards on retitle).
  6. A test documents the split.
- **Data:** decks.
- **API and events:** findOrCreateDeck.
- **UI:** deck.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1670
- **Acceptance:**
  - [ ] By name.
  - [ ] Old cards stay.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the code finds cards by sourceKey and decks by name.
- **Arabic and RTL:** Deck names may be Arabic.

### COL-1675 Learner made keys move

- **Parent / sub-features:** parent COL-1670, children COL-1675.1 to COL-1675.2
- **What it does:** States the key rule for items without a channel id.
- **Rules and edge cases:**
  1. The item key is local: and the position in the roster.
  2. A learner item that moves in the roster gets a new key.
  3. The re-import then creates a new card and leaves the old one.
  4. The old card is not deleted.
  5. A stable id for learner items is proposed (see COL-1564).
  6. A test documents the duplicate.
- **Data:** cards.
- **API and events:** channelItemsToDeckCards.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/import.ts`
- **Dependencies:** COL-1670
- **Acceptance:**
  - [ ] Position key.
  - [ ] Duplicate risk.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] itemKey uses the index.
- **Arabic and RTL:** None.
