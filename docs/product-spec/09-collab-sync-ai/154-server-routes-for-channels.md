# 09.154 Server routes for channels

Repo facts checked at commit 37105ab by reading apps/server/src/routes/share-channels.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1570 Stateless channel routes

- **Parent / sub-features:** parent COL-1500, children COL-1570.1 to COL-1570.2
- **What it does:** Lists the server routes that only compute on a posted manifest and touch no database.
- **Rules and edge cases:**
  1. POST /share/channels/create, publish, apply, verify, describe, diff, apply-all, migrate-v1, invite, check-access and status take the manifest or items in the body.
  2. None of them reads or writes local tables.
  3. Each answers 200 with ok true and one result field.
  4. create needs channelId, type, title, authorHandle, visibility and at least one item; title max 200, authorHandle max 50, description max 1000, changelog max 500.
  5. publish needs the changelog (max 500) and allows an empty item list; apply defaults a missing changelog to an empty string.
  6. A body that fails its zod schema is rejected by readJson before the handler runs.
- **Data:** none.
- **API and events:** one POST route each.
- **UI:** JSON envelopes with ok.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1500
- **Acceptance:**
  - [ ] No state.
  - [ ] Same limits.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] server routes/share-channels.ts defines the schemas above.
- **Arabic and RTL:** Titles may be Arabic; the limit counts characters.

### COL-1571 Diff route not found

- **Parent / sub-features:** parent COL-1570, children COL-1571.1 to COL-1571.2
- **What it does:** States the one non-200 answer of the stateless routes.
- **Rules and edge cases:**
  1. POST /share/channels/diff looks both versions up in the posted manifest.
  2. If fromVersion or toVersion is missing the answer is 404 with ok false and the text version not found in manifest.
  3. Both numbers must be positive integers or the body is refused first.
  4. Diffing a version with itself is allowed and returns only unchanged ids.
  5. The CLI diff command prints the same text to stderr and sets exit code 1.
  6. A test asserts 404 for an unknown version and an all unchanged diff for equal versions.
- **Data:** none.
- **API and events:** POST /share/channels/diff.
- **UI:** 404 body.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] 404 text.
  - [ ] Same in CLI.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] postChannelDiff returns 404; CLI diff sets exitCode 1; the equal version case follows from diffVersions, not run.
- **Arabic and RTL:** Message is English.

### COL-1572 Subscribe route status codes

- **Parent / sub-features:** parent COL-1570, children COL-1572.1 to COL-1572.2
- **What it does:** States what the subscribe route answers in each case.
- **Rules and edge cases:**
  1. 400 when a version checksum fails, with the bad version numbers in the text.
  2. 403 when the visibility gate refuses, with the gate reason.
  3. 409 when the channel is already subscribed locally.
  4. 200 with the subscription, itemCount and localVersion on success.
  5. The order is checksum, then gate, then duplicate, so a tampered manifest never reveals the duplicate state.
  6. A test asserts the order using a manifest that is both tampered and already subscribed.
- **Data:** subscriptions, items.
- **API and events:** POST /share/channels/subscribe.
- **UI:** 400, 403, 409, 200.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] Fixed order.
  - [ ] Four codes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] postChannelSubscribe has this order.
- **Arabic and RTL:** None.

### COL-1573 Subscribe seeds from the snapshot

- **Parent / sub-features:** parent COL-1570, children COL-1573.1 to COL-1573.2
- **What it does:** States what a successful subscribe writes.
- **Rules and edge cases:**
  1. It applies all pending versions to an empty list, so items come from the version snapshots in order.
  2. It saves the item list, then the subscription with the resulting version and a null last sync.
  3. It stores the title, author handle, type, visibility and seen version for the roster.
  4. It records the host only when hostBaseUrl is sent.
  5. The writes are separate calls, not one transaction (proposal: wrap them).
  6. A test asserts the roster row after subscribe and no host when none is sent.
- **Data:** subscription, items, view.
- **API and events:** POST /share/channels/subscribe.
- **UI:** subscription object.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] Seed from snapshots.
  - [ ] No transaction.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] postChannelSubscribe makes four writes; transaction use inside each helper was not read.
- **Arabic and RTL:** None.

### COL-1574 Sync route answers

- **Parent / sub-features:** parent COL-1570, children COL-1574.1 to COL-1574.2
- **What it does:** States the status of the one and all sync routes.
- **Rules and edge cases:**
  1. POST /share/channels/sync answers 404 when no local subscription exists.
  2. A record whose outcome is failed answers 502 with ok false; any other outcome answers 200.
  3. The host used is the body hostBaseUrl, else the recorded host, else none.
  4. The body host override is for that run only and is not saved.
  5. POST /share/channels/sync-all always answers 200, even if every record failed, and returns the summary and records.
  6. A test asserts 502 for a failed sync and 200 for a failed sync-all.
- **Data:** sync records.
- **API and events:** POST /share/channels/sync, sync-all.
- **UI:** 404, 502, 200.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] 502 on fail.
  - [ ] sync-all 200.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] postChannelSync and postChannelSyncAll behave so.
- **Arabic and RTL:** Status text stays English.

### COL-1575 Loopback gate for hosts

- **Parent / sub-features:** parent COL-1570, children COL-1575.1 to COL-1575.2
- **What it does:** States when a plain http loopback host is allowed.
- **Rules and edge cases:**
  1. It needs the server's own environment variable LH_SHARE_ALLOW_HTTP_LOOPBACK set to 1.
  2. It is refused whenever NODE_ENV is production, even with the variable set.
  3. A request body cannot turn it on.
  4. It never opens LAN or private ranges.
  5. The same option object is passed to sync and sync-all.
  6. A test asserts that production wins over the variable.
- **Data:** environment.
- **API and events:** shareSyncTransportOptions.
- **UI:** an options object.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] Env only.
  - [ ] Production wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] shareSyncTransportOptions does this.
- **Arabic and RTL:** None.
