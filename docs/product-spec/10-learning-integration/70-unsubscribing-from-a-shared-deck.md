# 10.70 Unsubscribing from a shared deck

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns leaving a shared deck: stopping its updates, keeping or shedding its cards, and what the publisher never learns. Sharing and importing are DKC-007's family in `06-decks-hierarchy-and-settings.md`; the share-channel tables are named there.

Read in the tree before writing:

- DKC-007's family uses `shareChannelManifests`, `shareChannelSubscriptions` and `shareChannelItems` for the link path; subscribing imports and re-imports updates by `sourceKey` (CRD-001 rule 4). The way back out is not specified anywhere.

### USB-001 The learner can unsubscribe in one act, with the two outcomes for the cards named on the confirm

- **Parent / sub-features:** root of 10.70. Children USB-002 (what happens to the cards), USB-003 (resubscribing and the publisher's side).
- **What it does:** On a subscribed deck, an unsubscribe action stops all future updates; the confirm names the choice the learner is making about the cards already imported: keep them as a frozen local copy or remove them.
- **Rules and edge cases:**
  - 1. The confirm states the deck's name, the card count, the review history count and the two card outcomes plainly, because "unsubscribe" reads as harmless and its card consequences are anything but.
  - 2. Unsubscribing never touches review history: whichever card outcome is chosen, the learner's `revlog` rows stay, per the append-only history discipline, because their study record is theirs and the publisher's deck never owned it.
  - 3. After unsubscribing, no manifest fetch, no update check and no channel write happens for that subscription, because an unsubscribe that keeps polling is a subscription with worse UX.
  - 4. The subscription row records the end with a timestamp and the chosen card outcome, never a hard delete, because "did I ever follow that deck, and what did I choose" is a real question with a cheap answer.
  - 5. A test unsubscribes with each outcome and asserts the stop of fetches, the kept history and the recorded row.
  - 6. A test asserts no network call for the ended subscription.
- **Data:** `shareChannelSubscriptions` gains `ended_at` and `end_outcome` (`new` columns, migration placeholder).
- **API and events:** the share-channel write path. Event `deck.share_unsubscribed`.
- **UI:** the unsubscribe action with its confirm on the deck.
- **Repo placement:** core `packages/core/src/share-channels/` (exists per DKC-007), the deck view, tests (`new`).
- **Dependencies:** DKC-007, CRD-001.
- **Acceptance:**
  - [ ] Confirm names counts and both outcomes.
  - [ ] History always kept.
  - [ ] Fetching truly stops.
  - [ ] The end is recorded, not erased.
- **Test plan:** an outcome test; a no-fetch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no unsubscribe path exists; `shareChannelSubscriptions` has no end state.
- **Arabic and RTL:** The confirm and its outcomes are translated with the counts in the learner's digits.

### USB-002 Keeping the cards freezes them as ordinary local cards; removing them is a stated deletion with the undo window

- **Parent / sub-features:** USB-001. Children USB-002.1 (the frozen copy), USB-002.2 (the removal).
- **What it does:** "Keep" detaches the imported cards from the channel: they become ordinary local cards with their edits and scheduling intact. "Remove" deletes the channel-imported cards under DKC-005's deletion discipline.
- **Rules and edge cases:**
  - 1. Kept cards lose only their link to the channel: content, tags, scheduling state and the learner's edits stay exactly, per CRD-001's content-state separation, because the learner's work on a borrowed card was always theirs.
  - 2. A kept card's provenance line (PRV-001's family) updates to past tense - "imported from X, followed until <date>" - because provenance stays true after the link ends.
  - 3. Removal targets exactly the cards whose `sourceKey` belongs to the subscription, never cards the learner made in the same deck, because a shared deck the learner extended is partly theirs and the boundary is the `sourceKey`, not the deck.
  - 4. Removal carries DKC-005's undo window with its stated seconds and counts, because a misread confirm should cost a click, not a course.
  - 5. A test keeps and asserts frozen content, intact scheduling and the updated provenance.
  - 6. A test removes and asserts only the channel cards go, inside the undo window.
- **Data:** the cards' `source`/`sourceKey` stay for kept cards (provenance); removed cards follow DKC-005's deletion shape.
- **API and events:** covered by USB-001's event plus `deck.cards_removed`.
- **UI:** the two outcome paths after the confirm.
- **Repo placement:** core `packages/core/src/share-channels/` (exists), tests (`new`).
- **Dependencies:** USB-001, CRD-001, DKC-005, PRV-001.
- **Acceptance:**
  - [ ] Frozen copy keeps everything but the link.
  - [ ] Removal bounded by `sourceKey`, with undo.
  - [ ] Provenance updates to past tense.
- **Test plan:** a keep test; a remove test.
- **Sources:** our design.
- **Baseline:** `[ ]` no post-unsubscribe card handling exists.
- **Arabic and RTL:** The provenance line and outcome words are translated.

### USB-003 Resubscribing is a fresh start that reunites with kept cards by `sourceKey`, and the publisher never learns who left

- **Parent / sub-features:** USB-001. Children USB-003.1 (the return), USB-003.2 (the publisher's blindness).
- **What it does:** Following the same link again creates a new subscription; cards the learner kept are matched by `sourceKey` and re-linked rather than duplicated, and the publisher's side shows counts, never identities of leavers.
- **Rules and edge cases:**
  - 1. The new subscription re-imports per DKC-007's rules, and `sourceKey` matching (CRD-001 rule 4) re-links kept cards instead of doubling them, because a return that duplicates a hundred cards is a punishment for leaving.
  - 2. Re-linked cards keep the learner's local edits under the same conflict rule any re-import uses, per CRD-001, because leaving and returning must not launder away the learner's fixes.
  - 3. Cards the learner removed are imported fresh as new cards, stated plainly, because removal was their choice and its consequence is a clean slate for those cards.
  - 4. The publisher's manifest and channel carry subscriber counts at most, never who subscribed, left or returned, per the share channel's privacy rule (DKC-007 rule 5's family), because a publisher watching individuals come and go is surveillance wearing a leaderboard.
  - 5. A test leaves with kept cards, returns, and asserts re-linking without duplication.
  - 6. A test asserts the publisher's visible data carries no leaver identity.
- **Data:** a new subscription row (USB-001's shape); card re-linking by existing columns.
- **API and events:** the share-channel path. Event `deck.share_resubscribed`.
- **UI:** the deck's re-followed state.
- **Repo placement:** core `packages/core/src/share-channels/` (exists), tests (`new`).
- **Dependencies:** USB-001, USB-002, CRD-001, DKC-007.
- **Acceptance:**
  - [ ] Return re-links, never duplicates.
  - [ ] Edits survive per the stated rule.
  - [ ] The publisher sees counts, never people.
- **Test plan:** a return test; a privacy test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resubscribe handling exists.
- **Arabic and RTL:** The deck's state words are translated.
