# 09.166 Hosted channel store

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-host.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1690 Hosting a manifest

- **Parent / sub-features:** parent COL-1660, children COL-1690.1 to COL-1690.2
- **What it does:** States what host does and refuses.
- **Rules and edge cases:**
  1. The manifest is parsed against the manifest schema; a bad one throws.
  2. A channel id already hosted returns ok false with channel, the id in quotes, is already hosted.
  3. Otherwise one row is inserted with the id and the manifest as JSON text.
  4. The call does not run the checksum check on the versions.
  5. So a manifest with a wrong checksum can be hosted and is refused later by subscribers (proposal: verify on host).
  6. A test asserts the duplicate text and that a bad checksum is accepted today.
- **Data:** share_channel_manifests.
- **API and events:** hostChannel.
- **UI:** ok, manifest.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] Schema only.
  - [ ] No checksum.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] hostChannel parses and inserts with no verifyManifest.
- **Arabic and RTL:** None.

### COL-1691 Reading a hosted manifest

- **Parent / sub-features:** parent COL-1690, children COL-1691.1 to COL-1691.2
- **What it does:** States how a hosted manifest is read back.
- **Rules and edge cases:**
  1. The row is parsed against the schema on every read.
  2. A missing row returns nothing.
  3. A stored row that no longer parses throws.
  4. The throw is not caught in the list either, so one bad row breaks the whole list.
  5. Skipping and flagging a bad row is proposed.
  6. A test documents the throw.
- **Data:** manifest rows.
- **API and events:** getHostedChannel.
- **UI:** a manifest.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Parse each read.
  - [ ] One bad row breaks list.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] parseManifest has no catch.
- **Arabic and RTL:** None.

### COL-1692 Hosted list order

- **Parent / sub-features:** parent COL-1690, children COL-1692.1 to COL-1692.2
- **What it does:** States the order of the hosted list.
- **Rules and edge cases:**
  1. The list is ordered by the row update time, newest first.
  2. Each entry has the id, title, current version and update time.
  3. Hosting or publishing moves a channel to the top.
  4. Reading does not change the order.
  5. The update time is the row time, not the version publish time.
  6. A test asserts the order after a publish.
- **Data:** manifest rows.
- **API and events:** listHostedChannels.
- **UI:** a list.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Row time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] orderBy desc updatedAt.
- **Arabic and RTL:** Times follow the locale.

### COL-1693 Publishing a hosted version

- **Parent / sub-features:** parent COL-1690, children COL-1693.1 to COL-1693.2
- **What it does:** States how the next version is saved.
- **Rules and edge cases:**
  1. The read and the write run in one transaction.
  2. A channel not hosted returns ok false with channel, the id in quotes, is not hosted here.
  3. The new manifest comes from the publish engine with the items and changelog, and an optional time for tests.
  4. The row JSON and update time are replaced in one update.
  5. The items list is the whole new list (see COL-1661).
  6. A test asserts the not hosted text.
- **Data:** manifest rows.
- **API and events:** publishHostedChannelVersion.
- **UI:** ok, manifest.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] One transaction.
  - [ ] Whole list.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] db.transaction wraps read and update.
- **Arabic and RTL:** None.

### COL-1694 Unhosting

- **Parent / sub-features:** parent COL-1690, children COL-1694.1 to COL-1694.2
- **What it does:** States the delete.
- **Rules and edge cases:**
  1. The manifest row is deleted.
  2. Zero rows deleted returns ok false with channel not hosted here.
  3. Proposals for the channel are not deleted.
  4. Subscribers' local copies are untouched.
  5. A later host of the same id starts again at the manifest given, with old proposals still attached by id.
  6. A test asserts that proposals survive an unhost.
- **Data:** manifest rows.
- **API and events:** unhostChannel.
- **UI:** ok.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Row deleted.
  - [ ] Proposals stay.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] unhostChannel deletes one table only.
- **Arabic and RTL:** None.

### COL-1695 Hosting error texts

- **Parent / sub-features:** parent COL-1690, children COL-1695.1 to COL-1695.2
- **What it does:** States the fixed error texts.
- **Rules and edge cases:**
  1. Already hosted, not hosted here and channel not hosted here are three different texts for three paths.
  2. The first two include the channel id in single quotes; the last does not.
  3. An agent or the panel shows them as given.
  4. The texts are English and carry no code (proposal: codes).
  5. The web handler returns them with status 200 (see COL-1594).
  6. A test asserts the three texts.
- **Data:** none.
- **API and events:** host helpers.
- **UI:** error text.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Three texts.
  - [ ] No codes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the three strings are in the file.
- **Arabic and RTL:** Texts are English.
