# 12.06 Shared channel sync

**Status:** reachable - `packages/core/src/share-channels/bounded-body.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-bounded-body.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/engine.ts` (the four merge rules in the module header, `applyChannelUpdate`, `applyAllPendingVersions`, `pendingVersions`, `verifyManifest`, `canSubscribe`), `packages/core/src/share-channels/bounded-body.ts` (`MAX_VERSIONS_PER_MANIFEST = 200`, `MAX_ITEMS_PER_VERSION = 10_000`, `MAX_ITEM_CONTENT_BYTES`), `packages/core/src/share-channels/collections.ts` and `packages/db/src/schema.ts` (`share_channel_manifests`, `share_channel_subscriptions`, `share_channel_items`, `share_channel_sync_records`, `channel_collections`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

The engine's merge rules already exist and are correct as far as they go: learner state is never written by an update, channel-owned fields update where the learner has not diverged, the learner's version wins on a conflict, and applying a version twice changes nothing. What follows is the sync layer around those rules: when a pull happens, what is recorded, what a failure looks like, and what happens when the host is unreachable or gone.

### HIS-120 What a channel sync moves

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-120.1 to HIS-120.3
- **What it does:** States exactly which rows a channel sync reads and writes, so nobody has to infer whether a note, a schedule or a progress value can be overwritten by a publisher.
- **Rules and edge cases:**
  1. A pull reads one manifest (`share_channel_manifests.manifest_json`) and the versions it does not yet hold. It writes only `share_channel_items.channel_content`, `channel_revision` and `local_content`.
  2. `share_channel_items.learner_state` is never written by a pull, at any version, for any reason. This is rule 1 of the engine header and is asserted by a test that snapshots the column before and after a full apply.
  3. A learner-created item (`itemKey` prefixed `local:`) is never touched by a pull, even if a publisher later uses the same id.
  4. Subscription display fields (`title`, `authorHandle`, `contentType`, `visibility`, `seenVersion`) are refreshed from the manifest on each successful pull, because they are denormalized copies and nothing else refreshes them.
  5. A pull never deletes a local item that the channel dropped. It marks the item as `channel-removed` in a local flag and keeps the learner's content, because the learner may have notes on it.
  6. Progress, scheduling and review state live only in `learner_state`; a channel that tries to carry them in item content is rejected at validation, not silently ignored.
  7. A pull writes no rows when the manifest's `currentVersion` equals the subscription's `seenVersion`.
  8. `localVersion` on the subscription increases once per applied version, so the count of applied versions is visible without reading items.
  9. A channel with `hostBaseUrl` null is local-only: it syncs nothing and the UI must not show a sync control for it.
  10. Nothing in a channel sync touches ordinary notes, decks the learner authored, or any table outside the five `share_channel*` and `channel_collections` tables.
- **Data:** existing tables. No new columns except `channel_removed` on `share_channel_items`.
- **API and events:** `applyChannelUpdate` and `applyAllPendingVersions` in `packages/core/src/share-channels/engine.ts`; local event `channel.applied`.
- **UI:** channel page shows a sync control only when `hostBaseUrl` is set; removed items show a "no longer in the channel" tag.
- **Repo placement:** `packages/core/src/share-channels/engine.ts` (extend), `packages/db/src/schema.ts` (one column).
- **Dependencies:** HIS-121, HIS-122, HIS-123.
- **Acceptance:**
  - [ ] A full apply leaves `learner_state` byte-identical, proven by a snapshot test.
  - [ ] A `local:` item survives a pull that shares its id space.
  - [ ] A dropped channel item keeps its local content and gains the removed flag.
- **Test plan:** unit tests over the engine with fixture manifests; integration test through the local database.
- **Sources:** none external. The merge rules are the repo's own.
- **Baseline:** [~] The merge rules and the five tables exist, and a removal is recorded rather than only applied: `removedCount` on the update result (`packages/core/src/share-channels/engine.ts:151`, incremented at `:281-293`) and `removedIds` from the manifest diff (`:456`, `:477`). What is missing is the stated scope test and any UI distinction for local-only channels.
- **Arabic and RTL:** Channel titles and item text follow `dir="auto"`. The removed tag is localized and sits at the logical end of the row.

### HIS-121 When a pull happens

- **Parent / sub-features:** parent HIS-120, children HIS-121.1 to HIS-121.3
- **What it does:** Fixes the triggers for a channel pull and the rate, so a learner's phone does not poll a host on a timer the app never states.
- **Rules and edge cases:**
  1. A pull runs on: app open, manual refresh, and a foreground return after more than 30 minutes (proposal). There is no background timer and no push-triggered pull in this entry.
  2. One pull per channel at a time; a second request while one is in flight is joined to the first rather than queued twice.
  3. After a failed pull, retry backs off 1, 5, 15, 60 minutes (proposal), and stops until the next app open after four failures.
  4. A pull that finds no new version writes `lastSyncAt` and nothing else, so the timestamp means "checked", not "changed".
  5. A pull is skipped when the device is on a metered connection and the pending bytes exceed 2 MB (proposal); the channel page offers a manual refresh that ignores the skip.
  6. Manual refresh is allowed at most once per 30 seconds per channel and answers with the time of the last check rather than an error.
  7. Pulls are sequential across channels, one channel at a time, so a learner with 40 subscriptions does not open 40 connections at once.
  8. A pull never runs while a restore is in progress, because the restore rewrites the same tables.
  9. The subscription's `lastSyncAt` is written even when the pull was skipped, with the skip reason, so the page can say why it did not update.
  10. No pull happens for a channel whose host returned 410 Gone until the learner acts, because a removed host is a decision, not a retry.
- **Data:** `share_channel_subscriptions.lastSyncAt`, `lastOutcome`, `failureCount`.
- **API and events:** local scheduler `channel.sync.request` with reason `open`, `manual`, `foreground`.
- **UI:** channel page shows "checked 2 hours ago" and a refresh button with the 30 second cooldown.
- **Repo placement:** client sync loop in `apps/web/src/`, `packages/core/src/share-channels/transport.ts`.
- **Dependencies:** HIS-120, HIS-125, HIS-106 (storage and connection awareness).
- **Acceptance:**
  - [ ] Two refresh taps inside 30 seconds produce one pull and one timestamp.
  - [ ] Backoff sequence matches the stated minutes in a fake clock test.
  - [ ] A 410 host stops pulls and the page says so.
- **Test plan:** unit tests for the scheduler with a fake clock; manual test on a metered connection.
- **Sources:** none external. Intervals and the 2 MB threshold are proposals.
- **Baseline:** [~] A subscription records `lastSyncAt`, the engine detects a pending update, and the transport retries with exponential backoff (`packages/core/src/share-channels/transport.ts:248-250`, waited at `:460` and `:507`). What is missing is the trigger list, a single-flight rule and the metered skip.
- **Arabic and RTL:** Relative check times are localized; the refresh button label is a verb and stays at the inline-end of the header row.

### HIS-122 Pending versions and applying a chain

- **Parent / sub-features:** parent HIS-120, children HIS-122.1 to HIS-122.3
- **What it does:** States what happens when a learner is several versions behind, and why the result does not depend on how many versions they skipped.
- **Rules and edge cases:**
  1. `pendingVersions` returns every version above `seenVersion` in order; a pull applies the chain, not only the newest.
  2. Applying the same chain twice changes nothing the second time. This is rule 4 of the engine and is tested with a double apply comparing a full table dump.
  3. The manifest may carry at most `MAX_VERSIONS_PER_MANIFEST` (200) versions and one version at most `MAX_ITEMS_PER_VERSION` (10 000) items. A manifest over either bound is refused whole, not partially applied.
  4. A gap in the version chain (for example 3 then 5) refuses the pull with `version-gap` and leaves the local copy untouched, because applying 5 onto 3 without 4 is a guess.
  5. A version whose checksum does not match `verifyManifest` is refused and reported as `bad-checksum` with the version number; earlier good versions in the same manifest may still apply.
  6. The chain is applied inside one transaction per channel, so a crash mid-chain leaves either the previous `seenVersion` or the new one, never a half-applied chain.
  7. Progress is recorded per version in `applied_versions` on the sync record, so a resumed pull knows where it stopped.
  8. A learner 150 versions behind applies 150 steps, which is slower but bounded; the UI shows a progress line with the version count, not a spinner.
  9. An item that exists in the local copy but not in the target version keeps the learner's content and gains the removed flag, per HIS-120.
  10. Applying a chain writes one sync record, not one per version, with the version range in `fromVersion` and `toVersion`.
- **Data:** `share_channel_sync_records.applied_versions`; `share_channel_subscriptions.seenVersion`.
- **API and events:** `pendingVersions`, `applyAllPendingVersions`, `verifyManifest` in the engine.
- **UI:** progress line "applying version 12 of 150" during a long chain.
- **Repo placement:** `packages/core/src/share-channels/engine.ts` (extend error codes), `packages/core/src/share-channels/bounded-body.ts` (unchanged bounds).
- **Dependencies:** HIS-120, HIS-125.
- **Acceptance:**
  - [ ] A double apply produces identical table dumps.
  - [ ] A version gap is refused with `version-gap` and `seenVersion` unchanged.
  - [ ] A bad checksum refuses that version and reports its number.
  - [ ] A crash mid-chain leaves the previous version, proven by a forced failure test.
- **Test plan:** unit tests per error with fixture manifests; a forced-failure test around the transaction.
- **Sources:** none external.
- **Baseline:** [~] `pendingVersions`, `applyAllPendingVersions` and `verifyManifest` exist. The per-version applied list also exists (`appliedVersions` returned by `applyAllPendingVersions`, stored on the sync record). [ ] No `version-gap` refusal, no transaction boundary stated, no progress surface.
- **Arabic and RTL:** The progress line uses locale digits and a localized "of" construction; version numbers stay Western because they are identifiers.

### HIS-123 Divergence and the conflict record

- **Parent / sub-features:** parent HIS-120, children HIS-123.1 to HIS-123.3
- **What it does:** States how the app decides that a learner has diverged from the channel, what it records when it does, and what the learner sees.
- **Rules and edge cases:**
  1. Divergence is decided by `contentEquals(localContent, channelContent)` on the item. Equality is structural on the JSON value, not string equality, so key order does not create a false divergence.
  2. An item that is equal to its base takes the incoming channel content and updates `channelRevision`.
  3. An item that differs is left as the learner has it and a conflict is recorded with the local value, the incoming value and the version that introduced it.
  4. The learner's version wins by default, and the conflict record is how they can see what the publisher changed and choose the channel version instead.
  5. Choosing the channel version is a per-item action that sets `localContent` to the incoming value and clears the conflict. It never touches `learner_state`.
  6. A conflict on an item the publisher deleted is recorded as `removed-upstream` and the learner keeps the item with a tag.
  7. Conflicts are keyed by `(channelId, itemKey, version)`, so re-applying the same version does not duplicate the record.
  8. There is no automatic three-way merge of item content in this entry. The choice is the learner's version or the channel's version, per item.
  9. Conflict records are capped at 200 per channel (proposal); beyond that the oldest are dropped and the count of dropped conflicts is kept.
  10. A learner who never opens the channel still keeps their content: the conflict record is advisory and does not block anything.
- **Data:** new table `share_channel_conflicts` (id, channel_id, item_key, version, local_json, incoming_json, kind, created_at, resolved_at, resolution).
- **API and events:** engine records conflicts inside `applyChannelUpdate`; local event `channel.conflict`.
- **UI:** channel page lists conflicts with a two-column compare and two actions, keep mine or take channel.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`, `packages/db/src/schema.ts` (new table), channel view in `apps/web/src/`.
- **Dependencies:** HIS-120, HIS-122, HIS-021 (page history boundary).
- **Acceptance:**
  - [ ] Structural equality with reordered keys does not create a conflict.
  - [ ] A divergent item keeps the local value and gains a conflict row.
  - [ ] Taking the channel version clears the conflict and leaves `learner_state` unchanged.
  - [ ] A re-applied version does not duplicate a conflict row.
- **Test plan:** unit tests over `applyChannelUpdate` with fixture items; manual compare view test.
- **Sources:** none external.
- **Baseline:** [~] `contentEquals`, divergence detection and the learner-wins rule exist in the engine. [ ] No conflict table, no resolution action, no cap, no UI.
- **Arabic and RTL:** The compare view is two blocks, each `dir="auto"`, stacked in reading order; no side-by-side in narrow widths, because a mirrored two-column compare reads as the wrong order.

### HIS-124 Host binding, integrity and a dead host

- **Parent / sub-features:** parent HIS-120, children HIS-124.1 to HIS-124.3
- **What it does:** States what a channel trusts about its host, how integrity is checked, and what happens when the host disappears.
- **Rules and edge cases:**
  1. A channel records `hostBaseUrl` at subscribe time. A manifest fetched from a different origin is refused with `host-mismatch`.
  2. The manifest checksum is verified on every pull; a manifest whose checksum fails is refused whole with `bad-manifest`.
  3. Item content is bounded: at most `MAX_ITEM_CONTENT_BYTES` (1 MB) per item, `MAX_CONTENT_DEPTH` (32) nesting and `MAX_CONTENT_NODES` (100 000) nodes. A body over a bound is refused with `body-too-large` and the item id.
  4. A host answering 404 for the manifest marks the channel `host-gone` and keeps all local content. The channel is not deleted.
  5. A host answering 5xx is a retry case, not a gone case, and follows the backoff in HIS-121.
  6. A TLS failure or an expired certificate refuses the pull and names it as `tls-error`, distinct from an unreachable host, because the learner's action differs.
  7. A redirect to a different origin is refused rather than followed, so a host cannot move a channel to another origin silently.
  8. Channel ids and item keys are at most `MAX_CHANNEL_ID_LENGTH` (200) characters and are opaque strings; the client never derives a path from them without encoding.
  9. A gone host leaves the channel readable and the sync control disabled with the reason, and offers "remove this channel" which keeps items locally.
  10. No content is executed, evaluated or rendered as markup during a pull; item content is data and is validated as data before it reaches a renderer.
- **Data:** `share_channel_subscriptions.hostBaseUrl`, `lastOutcome`, plus `host_gone_at`.
- **API and events:** transport in `packages/core/src/share-channels/transport.ts`, bounds in `bounded-body.ts`; error codes `host-mismatch`, `bad-manifest`, `body-too-large`, `host-gone`, `tls-error`.
- **UI:** channel header shows a "host unavailable" state with the reason and the remove action.
- **Repo placement:** `packages/core/src/share-channels/transport.ts` (extend), `bounded-body.ts` (unchanged).
- **Dependencies:** HIS-121, HIS-122, HIS-125.
- **Acceptance:**
  - [ ] A manifest from another origin is refused with `host-mismatch`.
  - [ ] A 1 MB plus item is refused with `body-too-large` and the item id.
  - [ ] A redirect to another origin is refused, not followed.
  - [ ] A 404 marks the channel gone and keeps content.
- **Test plan:** transport tests with a fake host serving each failure; a body bound test at the boundary and one byte over.
- **Sources:** none external. Bounds are the repo's constants.
- **Baseline:** [~] `verifyManifest`, the body bounds and the redirect refusal exist (`guardedFetch` in transport.ts refuses cross-origin redirects with the transport code `host-refused`; the names `host-mismatch`, `host-gone` and `tls-error` above are proposals). [ ] No host binding rule, no gone state, no TLS distinction.
- **Arabic and RTL:** The unavailable notice is localized; a channel title stays `dir="auto"` and the reason line sits under it at the inline-start.

### HIS-125 Sync records and failure codes

- **Parent / sub-features:** parent HIS-120, children HIS-125.1 to HIS-125.3
- **What it does:** Makes every pull leave one record a support question can be answered from, without reading logs.
- **Rules and edge cases:**
  1. Each pull writes one `share_channel_sync_records` row with `fromVersion`, `toVersion`, `outcome` (`updated`, `already-current`, `failed`), `applied_versions`, `error_code` and `error_message`.
  2. `already-current` is written only when the pull completed and found nothing to apply; a skipped pull writes its own outcome `skipped` with a reason.
  3. Error codes are a closed set: `network`, `timeout`, `tls-error`, `host-mismatch`, `host-gone`, `bad-manifest`, `bad-checksum`, `version-gap`, `body-too-large`, `storage-full`, `cancelled`.
  4. `error_message` is a short diagnostic for developers, capped at 300 characters, and never contains item content or a learner's text.
  5. Records are pruned per channel to the newest 50 (proposal), so the table cannot grow without bound on a long-lived subscription.
  6. A record is written inside the same transaction as the apply, so a crash leaves no record claiming an apply that did not happen.
  7. The channel page shows the last three records in plain language, and the full list is available behind a details action.
  8. `storage-full` is a first-class code because a full disk is the most likely real failure on a phone, and it must not read as a network problem.
  9. Records are local only. They do not sync to other devices, because they describe this device's pulls.
  10. Deleting a channel deletes its records with it, under the area 12 trash rules for cascades.
- **Data:** `share_channel_sync_records` (existing) plus `skipped` outcome and the closed code set.
- **API and events:** writer in the channel sync client; no route.
- **UI:** "last checked" plus the last three outcomes, with a details list.
- **Repo placement:** client sync in `apps/web/src/`, `packages/db/src/schema.ts` (outcome values documented).
- **Dependencies:** HIS-121, HIS-122, HIS-124, HIS-051 (backup and restore boundary).
- **Acceptance:**
  - [ ] Every code in the closed set is produced by a test.
  - [ ] A crash mid-apply leaves no `updated` record.
  - [ ] Pruning at 51 rows leaves 50.
  - [ ] `error_message` never contains item content, asserted with a fixture containing a unique string.
- **Test plan:** unit tests per code with a fake host; pruning test; a content-leak test as above.
- **Sources:** none external.
- **Baseline:** [~] The table exists with `outcome`, `merge`, `applied_versions`, `error_code`, `error_message`. [ ] No `skipped`, no closed code set, no pruning, no transaction rule, no UI.
- **Arabic and RTL:** Outcomes are localized sentences; the details list shows times with localized formats and codes in Latin where they are shown at all.

### HIS-126 Channel collections

- **Parent / sub-features:** parent HIS-120, children HIS-126.1 to HIS-126.3
- **What it does:** States how a collection of channels syncs, which is a different object from a channel and must not inherit channel merge rules by accident.
- **Rules and edge cases:**
  1. A collection is a `channel_collections` row holding `lh-share-collection/v1` JSON with an ordered list of channel ids.
  2. Subscribing to a collection subscribes to each channel in it that the learner can access; a channel that refuses (invite required) is skipped with a per-channel reason and the rest proceed.
  3. The collection's own order is the publisher's order and is kept as a local copy; the learner may reorder their local view without changing the collection.
  4. A collection update that adds a channel does not auto-subscribe without the learner's action when the collection is invite-based; it shows as available.
  5. Removing a channel from a collection does not unsubscribe it and does not delete its items; it removes it from the collection view only.
  6. A collection never carries item content, notes or progress, only ids, titles and order.
  7. A collection with a channel id that no longer resolves keeps the id and shows it as missing rather than dropping it, so a host that comes back restores the entry.
  8. Collection sync writes one record per collection pull with the same code set as HIS-125, in a separate table row kind, so channel and collection failures are not confused.
  9. A collection larger than 200 channels is refused at validation.
  10. Deleting a collection deletes the collection row only.
- **Data:** `channel_collections` (existing). Add `lastSyncAt` and `lastOutcome`.
- **API and events:** `packages/core/src/share-channels/collections.ts` (extend); local event `collection.applied`.
- **UI:** collection page with the channel list, missing entries marked, and a per-entry subscribe action.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`, `packages/db/src/schema.ts`.
- **Dependencies:** HIS-120, HIS-121, HIS-125, HIS-127.
- **Acceptance:**
  - [ ] A collection with one invite-only channel subscribes the rest and reports the skipped one.
  - [ ] Removing a channel from a collection leaves the subscription intact.
  - [ ] A missing channel id survives a pull and renders as missing.
  - [ ] A 201 channel collection is refused.
- **Test plan:** unit tests over collections fixtures; integration test for partial subscribe.
- **Sources:** none external.
- **Baseline:** [~] `channel_collections` and the v1 collection schema exist. [ ] No sync record for collections, no partial subscribe rule, no missing-entry handling.
- **Arabic and RTL:** Collection titles follow `dir="auto"`; the ordered list is logical order and does not mirror, and the missing marker sits at the inline-end.

### HIS-127 Unsubscribing and keeping content

- **Parent / sub-features:** parent HIS-120, children HIS-127.1 to HIS-127.3
- **What it does:** States what unsubscribing does to items, notes and progress, because this is the action most likely to lose a learner's work if it is guessed at.
- **Rules and edge cases:**
  1. Unsubscribing stops pulls and removes the subscription row. It does not delete items.
  2. Items stay with their `localContent` and `learner_state` intact and are marked `detached`, so the deck or course still opens.
  3. A detached item never receives channel updates again, even if the learner resubscribes later; resubscribing creates a new subscription and re-matches items by `itemKey`, keeping learner state and taking channel content only where the learner has not diverged.
  4. Notes attached to detached items stay readable and editable.
  5. Progress on detached items continues to be recorded locally; it is the learner's data, not the channel's.
  6. Unsubscribe is one action with no confirmation dialog when there are no conflicts; it asks once when unresolved conflicts exist, because those records would be lost.
  7. Sync records for the channel are kept until the channel is removed, so a later support question still has the history.
  8. Removing a channel (a separate action) deletes subscription, items and records together and goes through the area 12 trash rules, so it is undoable within the retention window.
  9. A channel whose host is gone can be unsubscribed without network access.
  10. Neither action touches any other channel or collection.
- **Data:** `share_channel_items.detached` flag; subscription deletion; removal path through trash.
- **API and events:** `unsubscribe`, `removeChannel`; local events `channel.detached`, `channel.removed`.
- **UI:** unsubscribe action on the channel page with the one conflict confirmation; remove action in the details menu with a trash notice.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`, trash integration in `packages/core/src/tasks/trash.ts` (existing pattern).
- **Dependencies:** HIS-120, HIS-123, HIS-001 (trash).
- **Acceptance:**
  - [ ] Unsubscribe leaves item count unchanged and marks every item detached.
  - [ ] Resubscribe keeps `learner_state` and does not duplicate items.
  - [ ] Remove goes to trash and restores within the window.
  - [ ] Unsubscribe works with the host unreachable.
- **Test plan:** unit tests over the engine; integration test for remove and restore.
- **Sources:** none external.
- **Baseline:** [~] Partly built. Unsubscribe has two outcomes, keep and remove, with an undo window, no network call once ended, and a re-subscribe that does not duplicate kept cards (`packages/core/tests/share-channels-unsubscribe.test.ts`, `packages/db/tests/share-channel-unsubscribe.test.ts`). The model differs from this entry: it uses an end record rather than a detached flag, and it is not tied to `tasks/trash.ts`. Checked at commit 02520e00.
- **Arabic and RTL:** The confirmation text names the channel with `dir="auto"`; the destructive action sits at the logical end and is not the default focus.
