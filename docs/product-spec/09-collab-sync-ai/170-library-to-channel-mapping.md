# 09.170 Library to channel mapping

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/publish.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1730 Basic cards as items

- **Parent / sub-features:** parent COL-1690, children COL-1730.1 to COL-1730.2
- **What it does:** States how a basic card becomes an item.
- **Rules and edge cases:**
  1. The item id is card- and the card id.
  2. The content has front and back, and tags only when the card has any.
  3. A card counts as basic only when front and back are both text.
  4. The hint of a card is not carried.
  5. Card ids are local numbers, so two installs give different item ids for the same text.
  6. A test asserts the id and the tag rule.
- **Data:** items.
- **API and events:** deckCardsToChannelItems.
- **UI:** items.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Local ids.
  - [ ] No hint.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] publish.ts maps basic cards this way.
- **Arabic and RTL:** Front and back may be Arabic.

### COL-1731 Cloze cards as items

- **Parent / sub-features:** parent COL-1730, children COL-1731.1 to COL-1731.2
- **What it does:** States how a cloze card is flattened.
- **Rules and edge cases:**
  1. The answers are the text inside the double brace markers of each cloze number.
  2. The front is the text with every cloze replaced by an ellipsis in square brackets.
  3. The back is the answers joined by a semicolon and a space.
  4. A cloze with no match is skipped.
  5. An answer that holds a colon or a closing brace is cut at it, as the pattern excludes both.
  6. A test asserts the cut.
- **Data:** items.
- **API and events:** deckCardsToChannelItems.
- **UI:** items.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`
- **Dependencies:** COL-1730
- **Acceptance:**
  - [ ] Flattened.
  - [ ] Answer cut.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the regexes do this.
- **Arabic and RTL:** Answers may be Arabic.

### COL-1732 Skipped card formats

- **Parent / sub-features:** parent COL-1730, children COL-1732.1 to COL-1732.2
- **What it does:** States the skip reason.
- **Rules and edge cases:**
  1. A card that is neither basic nor a usable cloze is skipped.
  2. The reason reads unsupported card format and the card type.
  3. The card id is listed.
  4. The rest are published.
  5. The skipped list is not part of the manifest.
  6. A test asserts the reason text.
- **Data:** skipped list.
- **API and events:** deckCardsToChannelItems.
- **UI:** list.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`
- **Dependencies:** COL-1730
- **Acceptance:**
  - [ ] One reason.
  - [ ] Not in manifest.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the push to skipped does this.
- **Arabic and RTL:** None.

### COL-1733 Lessons as items

- **Parent / sub-features:** parent COL-1730, children COL-1733.1 to COL-1733.2
- **What it does:** States how a lesson becomes an item.
- **Rules and edge cases:**
  1. The item id is lesson- and the slug.
  2. The content has title, body, objectives with the single objective and the estimate when given.
  3. The body joins the theory sections; a section with a heading starts with two hashes, a space and the heading, then a blank line and the text.
  4. Sections are joined by a blank line.
  5. With no theory the body is the summary, else the title.
  6. A test asserts the body join.
- **Data:** items.
- **API and events:** courseLessonsToChannelItems.
- **UI:** items.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`
- **Dependencies:** COL-1730
- **Acceptance:**
  - [ ] Markdown body.
  - [ ] Fallbacks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] publish.ts maps lessons this way.
- **Arabic and RTL:** Bodies may be right to left.

### COL-1734 Lesson ids round trip

- **Parent / sub-features:** parent COL-1733, children COL-1734.1 to COL-1734.2
- **What it does:** States the id change across a publish and an import.
- **Rules and edge cases:**
  1. A published lesson id is lesson- and the slug.
  2. An import makes the lesson slug from that id, so it starts with lesson-.
  3. So a course published and imported gets lesson slugs with a lesson- prefix.
  4. Re-imports are stable since the id is stable.
  5. The slug of the source course and of the imported one differ.
  6. A test asserts the prefix.
- **Data:** slugs.
- **API and events:** publish, import.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`
- **Dependencies:** COL-1733
- **Acceptance:**
  - [ ] Prefix added.
  - [ ] Stable.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] derived from publish.ts and import.ts, both read.
- **Arabic and RTL:** Slugs of Arabic titles use the slug helper (not read).

### COL-1735 Change summary function

- **Parent / sub-features:** parent COL-1730, children COL-1735.1 to COL-1735.2
- **What it does:** States how the summary is computed.
- **Rules and edge cases:**
  1. Added is items whose id is new.
  2. Removed is previous items missing from the new list.
  3. Changed is items with the same id and different content text.
  4. The content compare is on JSON text, so key order counts as a change.
  5. A removed item is described as kept locally by subscribers.
  6. A test asserts the three lists.
- **Data:** summary.
- **API and events:** diffPublishableItems.
- **UI:** three lists.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`
- **Dependencies:** COL-1730
- **Acceptance:**
  - [ ] Three lists.
  - [ ] Text compare.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] diffPublishableItems does this.
- **Arabic and RTL:** None.
