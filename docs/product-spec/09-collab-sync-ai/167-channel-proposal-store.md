# 09.167 Channel proposal store

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-proposals.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1700 Creating a proposal

- **Parent / sub-features:** parent COL-1660, children COL-1700.1 to COL-1700.2
- **What it does:** States what create checks.
- **Rules and edge cases:**
  1. The channel must be hosted here, or ok false with channel, the id in quotes, is not hosted here.
  2. The operations are tried against the current manifest; a failure returns its error and nothing is stored.
  3. The proposal gets a random id, the current version as its base, status open and the time.
  4. The note defaults to an empty string.
  5. The stored operations are JSON text.
  6. A test asserts that a bad operation stores nothing.
- **Data:** channel_proposals.
- **API and events:** createChannelProposal.
- **UI:** ok, proposal.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] Dry run first.
  - [ ] Open status.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] createChannelProposal does this.
- **Arabic and RTL:** Notes may be Arabic.

### COL-1701 Proposal list

- **Parent / sub-features:** parent COL-1700, children COL-1701.1 to COL-1701.2
- **What it does:** States how proposals are listed.
- **Rules and edge cases:**
  1. The list is for one channel.
  2. A status filter returns only that status.
  3. The order is newest first by creation time.
  4. Each row is parsed against the proposal schema.
  5. A row that does not parse throws.
  6. A test asserts the order and the filter.
- **Data:** channel_proposals.
- **API and events:** listChannelProposals.
- **UI:** a list.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Parse throws.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] listChannelProposals does this.
- **Arabic and RTL:** None.

### COL-1702 Declining

- **Parent / sub-features:** parent COL-1700, children COL-1702.1 to COL-1702.2
- **What it does:** States the decline path.
- **Rules and edge cases:**
  1. A missing proposal returns ok false with proposal not found.
  2. A proposal not open returns ok false with proposal already and its status.
  3. A decline sets status declined and the decision time.
  4. It does not touch the manifest.
  5. The decline cannot be undone through this code.
  6. A test asserts the already declined text.
- **Data:** channel_proposals.
- **API and events:** decideChannelProposal.
- **UI:** ok, proposal.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Open only.
  - [ ] Manifest untouched.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the decline branch does this.
- **Arabic and RTL:** None.

### COL-1703 Accepting

- **Parent / sub-features:** parent COL-1700, children COL-1703.1 to COL-1703.2
- **What it does:** States the accept path.
- **Rules and edge cases:**
  1. The operations are applied onto the current version, which may be newer than the base.
  2. A failure in applying returns the error and leaves the proposal open.
  3. The result is published as the next version with the changelog Proposal: and the title.
  4. The proposal then records accepted, the version it produced and the decision time.
  5. The result carries the new version.
  6. A test asserts the changelog text and the version.
- **Data:** manifest, proposals.
- **API and events:** decideChannelProposal.
- **UI:** version.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Current version.
  - [ ] Changelog text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the accept branch does this.
- **Arabic and RTL:** Titles may be Arabic.

### COL-1704 Accept after the channel moved on

- **Parent / sub-features:** parent COL-1703, children COL-1704.1 to COL-1704.2
- **What it does:** States the stale base rule.
- **Rules and edge cases:**
  1. The base version is kept as a record of when the proposal was made.
  2. An accept uses the current manifest, not the base.
  3. An operation that no longer fits makes the accept fail and the proposal stays open.
  4. The owner sees only the error text.
  5. A stale mark in the inbox is proposed.
  6. A test asserts a failing accept leaves status open.
- **Data:** proposals.
- **API and events:** decideChannelProposal.
- **UI:** error text.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** COL-1703
- **Acceptance:**
  - [ ] Current manifest.
  - [ ] Stays open.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the code reads getHostedChannel at decide time.
- **Arabic and RTL:** None.

### COL-1705 Missing manifest at decide time

- **Parent / sub-features:** parent COL-1703, children COL-1705.1 to COL-1705.2
- **What it does:** States an edge case of accept.
- **Rules and edge cases:**
  1. If the channel was unhosted, an accept returns ok false with channel manifest missing.
  2. The proposal stays open.
  3. A decline still works for an unhosted channel.
  4. Open proposals of an unhosted channel remain in the list.
  5. Closing them on unhost is proposed.
  6. A test asserts both paths.
- **Data:** proposals.
- **API and events:** decideChannelProposal.
- **UI:** error text.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Accept fails.
  - [ ] Decline works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the branch checks the manifest only for accept.
- **Arabic and RTL:** None.
