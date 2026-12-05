# 10.109 When a publisher takes a deck down

Header: repo read at branch head `bc3dab97` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the publisher's exit: closing a share channel or deleting a published deck, and what that does to the people who subscribed. Subscribing and unsubscribing are USB-001's family (`70-unsubscribing-from-a-shared-deck.md`); the channel model is DKC-007's family (`06-decks-hierarchy-and-settings.md`); error reports are RCE-001's family (`108-reporting-a-cards-error-to-its-publisher.md`).

Read in the tree before writing:

- `06-decks-hierarchy-and-settings.md` (the channel tables a takedown closes)

### WDN-001 Closing a channel stops updates and new subscribers; existing copies stay

- **Parent / sub-features:** DKC-007's family.
- **What it does:** The publisher closes a channel in one confirmed act; the link stops working for new subscriptions, existing subscribers keep their copies exactly as they are, and no further updates flow.
- **Rules and edge cases:**
  - 1. The copy-is-yours rule (DKC-007) decides the hard question: a subscriber's cards, edits and scheduling state are untouched, because a takedown that reaches into learners' decks is a recall, and this product does not do recalls.
  - 2. The confirm names the consequences in plain order: the link dies for new people, current subscribers keep what they have, and this cannot be undone except by publishing a new channel, because a closed channel stays closed (the share-link rotation discipline, SIT-005's cousin).
  - 3. The subscriber's deck shows a quiet mark - "the publisher ended this share" - on next sync, because a deck that silently stops updating reads as broken sync, not as a decision.
  - 4. The dead link answers with an honest page: this deck is no longer shared, with no tease of its content, because the publisher's act was to stop publishing, not to leave a storefront up.
  - 5. Open error reports (RCE-001) close with the channel, recorded as closed-by-takedown, because a queue for a dead channel is debris.
  - 6. Deleting the published deck itself closes its channels first, in the same confirm flow, so no channel outlives its deck as a zombie.
  - 7. A test covers the subscriber copy surviving, the mark appearing, the link's honest page and reports closing.
- **Data:** `shareChannelManifests` gains `closedAt` in a new migration `0112_channel_close`; subscriptions keep their rows for the subscriber's own record.
- **API and events:** `POST /api/channels/:id/close`. Event `channel.closed`.
- **UI:** the close action with the confirm; the subscriber's mark; the dead-link page.
- **Repo placement:** the route (`apps/web`, `new`), the subscriber mark in the deck list (`edit`), the migration with the others.
- **Dependencies:** DKC-007's family; USB-001's family; RCE-001's family.
- **Acceptance:**
  - [ ] Copies survive untouched; the mark appears on sync; the link answers honestly; reports close with the channel.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no close path exists on channels.
- **Arabic and RTL:** the confirm, mark and dead-link page localize and mirror.

### WDN-002 The publisher is told who this affects, as a count, before they confirm

- **Parent / sub-features:** WDN-001.
- **What it does:** The confirm states the current subscriber count, because closing a channel twelve people study from is a different act than closing one nobody found, and the number belongs in the decision.
- **Rules and edge cases:**
  - 1. The count is a number, never a list, matching USB-001's rule that the publisher never learns who left - and here, never learns who stayed, because the channel's privacy stance does not flip at its funeral.
  - 2. The count is as-of-now and says so, because a cached count dressed as current is a small lie at the exact moment honesty matters.
  - 3. A test covers the count's presence and freshness.
- **Data:** none.
- **API and events:** none; the confirm reads the count live.
- **UI:** the count line in the confirm.
- **Repo placement:** with WDN-001.
- **Dependencies:** WDN-001; USB-001's family.
- **Acceptance:**
  - [ ] The confirm carries the live count, as a number only.
- **Test plan:** the freshness test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the count uses the reader's digits.
