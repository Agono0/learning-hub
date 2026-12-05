# 21.41 Channel proposals

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/share-channels/proposals.ts` (95 lines, fully read): proposal and operation schemas (upsert or remove, 1 to 500 operations, status open, accepted or declined) and `applyProposalOperations`, which applies operations onto the current version, skips unknown removes and identical upserts, assigns revision 1 to new items and keeps the old revision on updates, and rejects a proposal that changes nothing. Findings: the base version is stored but never checked in the apply step; content compare uses JSON text. Owner accept and decline handlers live elsewhere and were not read.

### SOC-2503 A proposal to change a channel

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** A collaborator proposes changes and the owner accepts or declines.
- **Rules and edge cases:**
  - 1. A proposal holds id, channel id, author handle (1 to 50), title (1 to 200), note (up to 2000, default empty), base version, operations, status, created time and, when accepted, the accepted version.
  - 2. Status is open, accepted or declined and defaults to open.
  - 3. The base version is a positive whole number.
  - 4. Operations number 1 to 500.
  - 5. Accepting applies the operations onto the current version and publishes the next, so every subscriber gets it through normal sync.
  - 6. Declining changes no content.
  - 7. A proposal is a request and changes nothing until the owner accepts.
  - 8. A test asserts 0 and 501 operations are refused.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`:`:1` to `:30` and `:50` to `:67`.
- **Dependencies:** SOC-2503.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/proposals.ts`:`:1` to `:30` and `:50` to `:67`.
- **Baseline:** `[x]` the schema exists, owner actions are in other code and were not read.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2504 Two kinds of operation

- **Parent / sub-features:** SOC-2503.
- **What it does:** An operation either upserts an item or removes one.
- **Rules and edge cases:**
  - 1. An upsert holds an item id and a content object.
  - 2. Content is a free object and its shape is checked by the channel's payload rules elsewhere.
  - 3. A remove holds an item id.
  - 4. Both ids must be at least 1 character.
  - 5. The kind field picks the shape and any other kind is refused.
  - 6. Revisions are assigned on publish and not by the proposer.
  - 7. A learner proposing a card or lesson uses the same payload shapes as the channel.
  - 8. A test asserts an unknown kind is refused.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`:`:20` to `:28`.
- **Dependencies:** SOC-2503.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/proposals.ts`:`:20` to `:28`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2505 Applying operations

- **Parent / sub-features:** SOC-2503.
- **What it does:** Operations are applied onto the current version's items.
- **Rules and edge cases:**
  - 1. The start is the items of the current version, and a missing current version is an error.
  - 2. A remove of an unknown id is skipped.
  - 3. An upsert identical to the current item is skipped.
  - 4. A new upsert gets revision 1 and an existing item keeps the revision it had.
  - 5. Operations run in order, so a later one can override an earlier one.
  - 6. The result holds the next items and a summary of added, updated and removed.
  - 7. Finding: the base version is never checked here, so a proposal written for an old version is applied onto the current one.
  - 8. A test applies an upsert and a remove and asserts the summary.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`:`:60` to `:100`.
- **Dependencies:** SOC-2503.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/proposals.ts`:`:60` to `:100`.
- **Baseline:** `[x]` exists, the base version check `[ ]`.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2506 A proposal that changes nothing

- **Parent / sub-features:** SOC-2503.
- **What it does:** An empty effect is refused.
- **Rules and edge cases:**
  - 1. If no operation changed anything the result is an error saying the proposal changes nothing.
  - 2. No version is published in that case.
  - 3. The owner sees the message and the proposal can be declined.
  - 4. Skipped operations are not listed, a gap.
  - 5. The summary counts compare content with JSON text, so key order matters, a finding.
  - 6. The proposer sees the same message.
  - 7. The error is plain text and holds no personal data.
  - 8. A test applies only unknown removes and asserts the error.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`:`:70` to `:101`.
- **Dependencies:** SOC-2503.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/proposals.ts`:`:70` to `:101`.
- **Baseline:** `[x]` exists, the skipped list `[ ]`.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2507 Owner review before publishing

- **Parent / sub-features:** SOC-2503.
- **What it does:** The owner decides, and a proposal never reaches subscribers by itself.
- **Rules and edge cases:**
  - 1. Only the owner accepts or declines.
  - 2. The owner sees the title, the note, the author handle and the summary of the change first.
  - 3. Accepting publishes a new version with a change note naming the proposal title.
  - 4. Declining keeps the note for the proposer.
  - 5. The proposer can withdraw an open proposal, `proposal`.
  - 6. Proposals never carry a price or a reward.
  - 7. Handles are shown as text and the proposal list is not ranked.
  - 8. A test asserts a proposal does not change the channel until accepted.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`:`:1` to `:12` and `:35` to `:40`.
- **Dependencies:** SOC-2503.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/proposals.ts`:`:1` to `:12` and `:35` to `:40`.
- **Baseline:** `[~]` the schema and the apply step exist, owner actions `[unverified]`.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2508 Stale proposals

- **Parent / sub-features:** SOC-2503.
- **What it does:** A proposal written against an old version needs care.
- **Rules and edge cases:**
  - 1. The base version is stored so the screen can say how many versions passed.
  - 2. The owner sees a stale mark when the base is not the current version.
  - 3. The apply step does not check it, a finding.
  - 4. A proposal in conflict, such as an upsert on an item that was removed, still applies and re-adds it.
  - 5. The owner can ask the proposer to rebase, `proposal`.
  - 6. The mark is advice and does not block accepting.
  - 7. Ids are never reused for different items, `[unverified]`.
  - 8. A test applies an upsert for a removed item and asserts it is added again.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`:`:36` to `:40` and `:60` to `:100`.
- **Dependencies:** SOC-2503.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/proposals.ts`:`:36` to `:40` and `:60` to `:100`.
- **Baseline:** `[ ]` proposal over the existing apply step.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.
