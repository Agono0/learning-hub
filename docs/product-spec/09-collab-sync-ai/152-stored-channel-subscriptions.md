# 09.152 Stored channel subscriptions

**Status:** reachable - `packages/db/src/repos/share-channels.ts` exists and the import graph reaches it; `packages/db/tests/share-channels-repo.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channels.ts (rowToSubscription, saveSubscription, listChannelSubscriptions, setSubscriptionHost, refreshSubscriptionManifestView). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1550 Subscription row

- **Parent / sub-features:** parent COL-010, children COL-1550.1 to COL-1550.2
- **What it does:** Lists what the database keeps per subscribed channel.
- **Rules and edge cases:**
  1. The table is share_channel_subscriptions, one row per channel id.
  2. The row holds local version, subscribed time and last sync time.
  3. It also holds title, author handle, content type, visibility, seen version and host address.
  4. The last six fields are display copies of the manifest and can be out of date.
  5. The host address is null for a local only channel.
  6. A test asserts one row per channel.
- **Data:** share_channel_subscriptions.
- **API and events:** none.
- **UI:** a channel list.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] One row each.
  - [ ] Display copies.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts reads and writes these columns.
- **Arabic and RTL:** Titles keep their own direction.

### COL-1551 Saving a subscription

- **Parent / sub-features:** parent COL-1550, children COL-1551.1 to COL-1551.2
- **What it does:** States what a save changes.
- **Rules and edge cases:**
  1. The save is an upsert on the channel id.
  2. On a repeat it updates the local version and last sync time only.
  3. The subscribed time is kept from the first save.
  4. Display fields are not touched by a save.
  5. They change only through the view refresh after a fetch.
  6. A test asserts that the subscribed time stays.
- **Data:** upsert.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1550
- **Acceptance:**
  - [ ] Subscribed time kept.
  - [ ] Display apart.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts saveSubscription does this.
- **Arabic and RTL:** None.

### COL-1552 Updates available flag

- **Parent / sub-features:** parent COL-1550, children COL-1552.1 to COL-1552.2
- **What it does:** States how the pending flag is computed.
- **Rules and edge cases:**
  1. hasPending is true when the seen version is higher than the local version.
  2. The seen version comes from the last fetch.
  3. A channel never fetched has seen version 0 and no flag.
  4. The flag is computed on read and not stored.
  5. A failed fetch leaves the flag as it was.
  6. A test asserts that seen 3 and local 2 is pending.
- **Data:** none.
- **API and events:** hasPending.
- **UI:** an updates available banner.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1550
- **Acceptance:**
  - [ ] Computed.
  - [ ] Not stored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts rowToSubscription computes it.
- **Arabic and RTL:** Banner is translated.

### COL-1553 Dashboard order

- **Parent / sub-features:** parent COL-1550, children COL-1553.1 to COL-1553.2
- **What it does:** States the list order.
- **Rules and edge cases:**
  1. listChannelSubscriptions orders by subscribed time, newest first.
  2. The store's own list for syncing orders by channel id.
  3. The two orders differ on purpose.
  4. No paging exists.
  5. A test asserts the dashboard order.
  6. The caller may pass its own database handle in tests.
- **Data:** none.
- **API and events:** list calls.
- **UI:** a channel list newest first.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1550
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Sync by id.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts has both orders.
- **Arabic and RTL:** None.

### COL-1554 Host address setter

- **Parent / sub-features:** parent COL-1550, children COL-1554.1 to COL-1554.2
- **What it does:** States how a host is recorded.
- **Rules and edge cases:**
  1. setSubscriptionHost writes the host address or null for one channel.
  2. It does not check the address.
  3. The host policy runs later at fetch time.
  4. A bad address is therefore stored and fails at the next sync.
  5. The address is used to group channels by host (proposal: check at save).
  6. A test asserts that null is accepted.
- **Data:** host_base_url.
- **API and events:** none.
- **UI:** a host field on a channel.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1550
- **Acceptance:**
  - [ ] No check at save.
  - [ ] Policy at fetch.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts updates the column with no check.
- **Arabic and RTL:** Addresses are Latin.

### COL-1555 View refresh

- **Parent / sub-features:** parent COL-1550, children COL-1555.1 to COL-1555.2
- **What it does:** States the display update.
- **Rules and edge cases:**
  1. refreshSubscriptionManifestView updates title, author, type, visibility and seen version for one channel.
  2. It is an UPDATE, so a channel with no row is silently not changed.
  3. It does not touch local version or sync time.
  4. It runs after each successful fetch.
  5. A manifest that changes its title shows the new title at once.
  6. A test asserts that an unknown channel changes nothing.
- **Data:** display columns.
- **API and events:** none.
- **UI:** a refreshed title.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1550
- **Acceptance:**
  - [ ] UPDATE only.
  - [ ] Versions apart.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts has this function.
- **Arabic and RTL:** Titles keep their own direction.
