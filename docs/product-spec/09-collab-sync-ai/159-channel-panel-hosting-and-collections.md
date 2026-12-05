# 09.159 Channel panel hosting and collections

Repo facts checked at commit 37105ab by reading apps/web/src/components/ShareChannelsPanel.tsx lines 1 to 640. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1620 Hosting a channel from text

- **Parent / sub-features:** parent COL-1610, children COL-1620.1 to COL-1620.2
- **What it does:** States the Hosting tab's host action.
- **Rules and edge cases:**
  1. The member pastes a manifest and the panel sends the host action.
  2. A reply with ok false shows its error or Could not host that channel.
  3. Success shows that the channel is hosted here and clears the box.
  4. The web handler answers 200 for a refused host, so the ok flag is the only signal.
  5. The hosted list reloads after each host or unhost.
  6. A test asserts the refusal text.
- **Data:** hosted channels.
- **API and events:** action host.
- **UI:** notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] ok flag.
  - [ ] List reloads.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] hostFromText does this.
- **Arabic and RTL:** None.

### COL-1621 Unhosting

- **Parent / sub-features:** parent COL-1620, children COL-1621.1 to COL-1621.2
- **What it does:** States what unhosting clears.
- **Rules and edge cases:**
  1. The unhost action is sent and the notice says the channel is no longer hosted here.
  2. If the proposal inbox was open on that channel it closes and its list empties.
  3. The panel does not check the reply, so a failed unhost still shows the notice.
  4. Subscribers keep their local copies.
  5. The hosted list reloads.
  6. A test asserts that the inbox closes.
- **Data:** hosted channels.
- **API and events:** action host-unhost.
- **UI:** notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1620
- **Acceptance:**
  - [ ] Reply ignored.
  - [ ] Inbox closes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] unhost() does this.
- **Arabic and RTL:** None.

### COL-1622 Submitting a proposal

- **Parent / sub-features:** parent COL-1620, children COL-1622.1 to COL-1622.2
- **What it does:** States the proposal form flow.
- **Rules and edge cases:**
  1. A proposal needs an open inbox channel, an author handle, a title, an optional note and an operations JSON array.
  2. A refused proposal shows its error or Proposal was rejected.
  3. Success clears title, note and operations but keeps the author.
  4. The inbox list reloads.
  5. The operations text is parsed without a guard.
  6. A test asserts which fields are cleared.
- **Data:** proposals.
- **API and events:** action proposal-create.
- **UI:** notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1620
- **Acceptance:**
  - [ ] Keeps author.
  - [ ] Parse not guarded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] submitProposal has no parse guard; a caller catch was not read.
- **Arabic and RTL:** None.

### COL-1623 Deciding a proposal

- **Parent / sub-features:** parent COL-1620, children COL-1623.1 to COL-1623.2
- **What it does:** States the owner's accept and decline.
- **Rules and edge cases:**
  1. Accept shows the new channel version from the reply.
  2. Decline shows Proposal declined.
  3. A refusal shows its error or Could not record that decision.
  4. After a decision the inbox and the hosted list reload.
  5. The handler answers 200 even when refused, so the ok flag decides.
  6. A test asserts the accept text with the version.
- **Data:** proposals.
- **API and events:** action proposal-decide.
- **UI:** notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1620
- **Acceptance:**
  - [ ] Accept version.
  - [ ] Reload both.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] decideProposal does this.
- **Arabic and RTL:** None.

### COL-1624 Saving a collection

- **Parent / sub-features:** parent COL-1620, children COL-1624.1 to COL-1624.2
- **What it does:** States how a collection is built.
- **Rules and edge cases:**
  1. The member picks hosted channels and types an id, title and owner handle.
  2. The panel fetches each picked manifest with host-get and skips any that fail.
  3. With none fetched the notice asks to pick at least one hosted channel.
  4. The saved record has schema lh-share-collection/v1, an empty description and both times set to now.
  5. Success clears the id, title and picks but keeps the owner handle.
  6. A test asserts the empty description.
- **Data:** collections.
- **API and events:** host-get, collection-save.
- **UI:** notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1620
- **Acceptance:**
  - [ ] Hosted only.
  - [ ] Empty description.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] saveNewCollection does this.
- **Arabic and RTL:** Titles may be Arabic.

### COL-1625 Importing a collection

- **Parent / sub-features:** parent COL-1620, children COL-1625.1 to COL-1625.2
- **What it does:** States what importing does to subscriptions.
- **Rules and edge cases:**
  1. The pasted collection is stored first; a failure shows Could not store that collection.
  2. Every channel not already subscribed is added from its latest version, like a pasted subscribe.
  3. Channels already present are skipped and counted.
  4. No host URL or invite token is recorded for the added ones, so they get no update checks in the banner.
  5. The notice gives the added and already present counts.
  6. A test asserts the counts and the missing host.
- **Data:** subscriptions.
- **API and events:** collection-save.
- **UI:** notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1620
- **Acceptance:**
  - [ ] Skip existing.
  - [ ] No host.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] importCollection does this.
- **Arabic and RTL:** None.
