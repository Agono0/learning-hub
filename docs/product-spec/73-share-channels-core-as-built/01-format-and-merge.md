# 73.1 The channel format and its merge rules (AS BUILT)

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. File: `packages/core/src/share-channels/engine.ts` (632 lines). Nothing was run.

### SHC-101 The manifest, versions and item identity

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC (shared material channels). Children: SHC-102. Siblings: SHC-103 to SHC-110.
- **What it does:** Defines what a shared channel is on the wire and in memory: one manifest with a current version and a history of versions, each version a full snapshot of its items, each item carrying publisher content and a revision. It also creates a channel, publishes a new version, verifies checksums, diffs versions, upgrades an older one-shot envelope and validates typed payloads.
- **Rules and edge cases:**
  1. The wire shape is `lh-share/v2`, `v: 2`. A manifest carries `channelId`, `type` (`deck` or `course`), `title` (200 max), `description` (1000 max), `authorHandle` (50 max), `visibility` (`link` or `invite`), `createdAt`, `currentVersion` and `versions` (`engine.ts` lines 91 to 119).
  2. Every version keeps a full copy of its items, up to 200 versions and 10 000 items per version (lines 80 to 88; caps in `bounded-body.ts` lines 22 to 24). History is therefore linear in the number of publishes, not a delta log.
  3. An item is `id`, `content` and `revision`. Ids are publisher-assigned and never reused across versions; a revision is a non-negative integer bumped on every content change (lines 57 to 77).
  4. Content is bounded at the schema, not only at the body: each item's content is measured for bytes, depth and node count (1 MiB, 32 deep, 100 000 nodes) and the measurement is cached per object (lines 62 to 76, 44).
  5. The manifest has a second, cumulative bound: the sum of every item's content across every version must stay under the body cap, so many just-under-cap items cannot add up to an unbounded manifest (lines 102 to 118).
  6. `createChannel` builds version 1 with every item at revision 1, a checksum over the items and changelog "Initial publication", then parses the result through the schema before returning it, so an invalid channel is never constructed (lines 164 to 203).
  7. `publishUpdate` takes the full list of items as they should exist in the new version. An item that is unchanged keeps its revision, a changed item gets `revision + 1`, a new item starts at 1, and an item left out of the list is removed from the channel (lines 208 to 240).
  8. Checksums come from the older share envelope's `computeEnvelopeChecksum` over the version's items, and `verifyManifest` recomputes them for every version, returning the bad version numbers (lines 366 to 373).
  9. `diffVersions` reports added, removed, changed and unchanged ids between two versions by comparing revisions, and `pendingVersions` lists every version above the subscription's local version, oldest first (lines 464 to 492).
  10. `migrateV1Envelope` upgrades a one-shot `lh-share/v1` envelope into a version-1 manifest. Item ids come from the envelope's own `id` fields when present, otherwise `item-1`, `item-2` by position; an envelope with no items becomes one item holding the whole payload (lines 536 to 569).
  11. Typed payloads are optional per content type: `DeckCardPayloadSchema` (front, back, optional hint, tags) and `CourseLessonPayloadSchema` (title, body, objectives, optional estimated minutes), and `validateVersionPayloads` returns one issue per invalid item without rejecting the version (lines 571 to 632).
  12. Visibility is a per-channel choice of `link` or `invite` (line 50). The module header describes the intent behind it; the product rule itself is `09-collab-sync-ai/128-channel-invite-tokens.md`.
- **Data:** none persisted in this module. The manifest is the stored unit elsewhere (see `65-db-as-built/06-db-repos-import-tenancy-share.md` for the repos).
- **API and events:** none. Pure functions and zod schemas.
- **UI:** none. The join page and the channel detail page render these shapes (`52-share-link-recipient-pages` SLK-101 to SLK-104).
- **Repo placement:** `packages/core/src/share-channels/engine.ts`, re-exported by `packages/core/src/share-channels/index.ts`, which exports all 12 modules. Tests: `packages/core/tests/share-channels.test.ts`.
- **Dependencies:** `../share` (`computeEnvelopeChecksum`), `../crypto-sync` (HMAC helpers used by invites), `./bounded-body` (caps and measuring), zod.
- **Acceptance:**
  - [ ] Creating a channel with two items yields version 1 with both at revision 1 and a matching checksum.
  - [ ] Publishing a version with one item changed and one omitted bumps the changed revision and drops the omitted item.
  - [ ] A manifest whose versions sum past the body cap fails to parse.
  - [ ] An item whose content is 33 levels deep fails to parse.
  - [ ] Verifying a manifest with a tampered item returns that version as bad.
- **Test plan:** `share-channels.test.ts` covers the schemas and the engine; `share-channels-analytics.test.ts` covers version history through analytics. Add a case for the cumulative cap and one for `migrateV1Envelope` with no `id` fields.
- **Sources:** `engine.ts` (read, whole file); test names (listed, not run).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Arabic content travels as JSON strings, and the bounds count bytes and nodes, not characters, so an Arabic item is measured by its UTF-8 size. Titles and handles are plain strings with no direction mark inserted.

### SHC-102 Merge rules: learner state, conflicts and batch apply

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Parent SHC-101. Children: none.
- **What it does:** Merges one published version into a subscriber's local items without touching the learner's own work, records conflicts instead of overwriting, and can apply every pending version in order.
- **Rules and edge cases:**
  1. A local item carries `channelItemId` (null for learner-created), `channelContent`, `channelRevision`, `localContent` and `learnerState` (`engine.ts` lines 132 to 145). The split between what the publisher owns and what the learner owns is the whole mechanism.
  2. Learner-created items are copied through untouched: `channelItemId === null` returns the item as it was (lines 288 to 291).
  3. An item the publisher removed stays local. It is kept with its learner state and counted in `removedCount`, because deleting it could destroy notes or scheduling progress (lines 293 to 298).
  4. Divergence is a content comparison: the learner diverged when `channelContent` is not null and differs from `localContent` (lines 300 to 302).
  5. A clean fast-forward adopts the publisher's content into both `channelContent` and `localContent` and keeps `learnerState` as it was (lines 316 to 326).
  6. A conflict is recorded when the channel changed an item the learner had also edited. The learner's content stays in `localContent`, the new publisher content is recorded as the new base so the same conflict is not reported twice, and the id is added to `conflicts` (lines 303 to 314).
  7. Re-applying the same version is a no-op: when the incoming revision is not greater than the stored one the item is returned unchanged, which is what makes batch apply idempotent (lines 303 to 307, 494 to 534).
  8. New publisher items are appended with empty `learnerState` (lines 328 to 342).
  9. The result reports `addedCount`, `updatedCount`, `removedCount`, `conflictCount`, the conflict ids and the new version (lines 344 to 356).
  10. `acceptChannelVersion` is the explicit conflict resolution: the learner accepts the publisher's content for one item, which replaces both content fields and the stored revision (lines 353 to 364).
  11. `applyAllPendingVersions` folds the per-version results, unions the conflict ids across versions, sorts them and reports the applied version numbers (lines 494 to 534).
  12. `hasPendingUpdate` is the cheap check the coordinator uses before any merge: the manifest's current version is above the local one (lines 253 to 255).
  13. Content equality is `JSON.stringify` comparison (line 257). Two objects with the same entries in a different key order count as different, which can report a conflict the learner did not make.
- **Data:** `Subscription` (channelId, localVersion, subscribedAt, lastSyncAt) and `LocalItem` as above (lines 122 to 145). Persistence is the host's (see SHC-108).
- **API and events:** none.
- **UI:** conflict counts and the conflict list are what a dashboard shows; the pages are outside this folder.
- **Repo placement:** `packages/core/src/share-channels/engine.ts` (merge section, lines 271 to 534). Tests: `packages/core/tests/share-channels.test.ts`.
- **Dependencies:** SHC-101 for the types.
- **Acceptance:**
  - [ ] A learner-created item survives a merge byte for byte.
  - [ ] An item the publisher deleted stays local and increments `removedCount`.
  - [ ] An item the learner edited and the publisher changed is reported once as a conflict and keeps the learner's text.
  - [ ] Applying the same version twice reports zero changes the second time.
  - [ ] Applying three pending versions reports one union of conflicts, sorted.
- **Test plan:** `share-channels.test.ts` covers the merge. Add a case for key-order-only differences (rule 13) and one for a conflict that is re-reported after a second publish.
- **Sources:** `engine.ts` merge section (read).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Arabic content is compared as JSON strings, so an edit that only changes diacritics is a divergence and becomes a conflict, which is the safe direction.
