# 12.102 Proposal and hosting history

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-host.ts and share-channel-proposals.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1080 Proposal history is kept

- **Parent / sub-features:** parent HIS-1070, children HIS-1080.1 to HIS-1080.2
- **What it does:** States what a proposal row records.
- **Rules and edge cases:**
  1. The row records the author handle, title, note, base version, operations, status and creation time.
  2. It records the accepted version and the decision time when decided.
  3. Nothing is deleted when a proposal is decided.
  4. So the inbox is a full history of requests for the channel.
  5. Pruning is not built.
  6. A test asserts that decided rows stay.
- **Data:** channel_proposals.
- **API and events:** none.
- **UI:** a list.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** HIS-1070
- **Acceptance:**
  - [ ] Kept.
  - [ ] No prune.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the table and decide code keep rows.
- **Arabic and RTL:** Times follow the locale.

### HIS-1081 Decision time is stored but not returned

- **Parent / sub-features:** parent HIS-1080, children HIS-1081.1 to HIS-1081.2
- **What it does:** States a field gap.
- **Rules and edge cases:**
  1. The decision time is written on accept and decline.
  2. The row to proposal mapping does not read the decision time.
  3. So the inbox cannot show when a decision was made.
  4. Showing it is proposed.
  5. The proposal schema was not read, so whether it has a field is unconfirmed.
  6. A test documents that the returned proposal has no decision time.
- **Data:** channel_proposals.
- **API and events:** rowToProposal.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** HIS-1080
- **Acceptance:**
  - [ ] Stored.
  - [ ] Not mapped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] rowToProposal omits it and ChannelProposalSchema has no decision time field.
- **Arabic and RTL:** None.

### HIS-1082 Which version an accept made

- **Parent / sub-features:** parent HIS-1080, children HIS-1082.1 to HIS-1082.2
- **What it does:** States the link from proposal to version.
- **Rules and edge cases:**
  1. An accepted proposal stores the version number it produced.
  2. The version's changelog reads Proposal: and the title.
  3. So a version can be traced to its proposal by that text and number.
  4. The link is not a foreign key.
  5. A renamed proposal title is not possible, so the text stays true.
  6. A test asserts that the number matches the manifest.
- **Data:** proposals, manifest.
- **API and events:** decideChannelProposal.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`
- **Dependencies:** HIS-1080
- **Acceptance:**
  - [ ] Number stored.
  - [ ] Text link.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] acceptedVersion and the changelog come from the accept branch.
- **Arabic and RTL:** Titles may be Arabic.

### HIS-1083 Unhost keeps the inbox

- **Parent / sub-features:** parent HIS-1080, children HIS-1083.1 to HIS-1083.2
- **What it does:** States what an unhost leaves.
- **Rules and edge cases:**
  1. Deleting the manifest row does not delete proposals.
  2. The proposals can still be listed by channel id.
  3. They cannot be accepted until the channel is hosted again.
  4. If it is hosted again with the same id, they apply to the new manifest.
  5. A warning or a clean up is proposed.
  6. A test asserts the list after an unhost.
- **Data:** proposals.
- **API and events:** unhostChannel.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** HIS-1080
- **Acceptance:**
  - [ ] Orphans.
  - [ ] Re host revives.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] unhostChannel touches one table.
- **Arabic and RTL:** None.

### HIS-1084 No version history table for hosts

- **Parent / sub-features:** parent HIS-1080, children HIS-1084.1 to HIS-1084.2
- **What it does:** States where hosted versions live.
- **Rules and edge cases:**
  1. All versions of a hosted channel live inside one manifest JSON.
  2. Each publish replaces the whole JSON.
  3. A history of the manifest as saved rows does not exist.
  4. The versions list inside the JSON is the only record.
  5. A corrupt write would lose it with no backup.
  6. A test documents the single column.
- **Data:** manifest rows.
- **API and events:** publishHostedChannelVersion.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** HIS-1080
- **Acceptance:**
  - [ ] One JSON.
  - [ ] No backup.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the update sets manifestJson only.
- **Arabic and RTL:** None.

### HIS-1085 Hosted list shows activity, not versions

- **Parent / sub-features:** parent HIS-1080, children HIS-1085.1 to HIS-1085.2
- **What it does:** States what the hosted list says about history.
- **Rules and edge cases:**
  1. The list shows the current version and the row update time.
  2. It does not show the changelog of the latest version.
  3. The update time moves on publish, not on a proposal decline.
  4. A decline therefore leaves the order unchanged.
  5. A last change line is proposed.
  6. A test asserts that a decline does not reorder.
- **Data:** manifest rows.
- **API and events:** listHostedChannels.
- **UI:** a list.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** HIS-1080
- **Acceptance:**
  - [ ] No changelog.
  - [ ] Order by publish.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the list reads row times and the manifest version.
- **Arabic and RTL:** Times follow the locale.
