# Db test contracts: share channels core

Grounded in `packages/db/tests/{share-channels-repo,share-channel-import,share-channel-publish,share-channel-collections,share-channel-host-proposals}.test.ts` (read this session).

### DISC-531 Share channels repository contract

- **What it does:** tests/share-channels-repo.test.ts (197 lines) pins the channel sync store: subscriptions, manifests, and local items over the DbChannelSyncStore.
- **Repo placement:** `packages/db/tests/share-channels-repo.test.ts` over `src/repos/share-channels.ts`.
- **Rules:**
  - The store implements the core sync contract against real tables: `subscribeToChannel`, `createChannel`, and `publishUpdate` from `@learning-hub/core` drive it through `SyncCoordinator` with an `InMemoryChannelTransport`.
  - Manifests (`ChannelManifest`) and `LocalItem` rows persist and round-trip; the db store is a drop-in for the in-memory store the core tests use.
  - Subscription state survives reopening the database; nothing about a subscription is session-only.
  - The suite builds databases in memory through the standard harness (schema plus migrations).
- **Acceptance:**
  - [ ] A subscription persisted through the coordinator reads back after reopen.
  - [ ] Published updates appear in the subscriber's local items.
  - [ ] The db store satisfies the same operations as the in-memory one.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channels-repo.test.ts` shipped.
- **Dependencies:** DISC-457, DISC-460.
- **Cross-references:** Test-side pair of PLAT-1694 (canonical implementation entry).
- **Notes:** The db store passing the core coordinator contract is what makes channels work identically in tests and on devices.

### DISC-532 Share channel import contract

- **What it does:** tests/share-channel-import.test.ts (140 lines) pins importing channel content into local decks and courses: `importChannelDeck` and `importChannelCourse`.
- **Repo placement:** `packages/db/tests/share-channel-import.test.ts` over `src/repos/share-channel-import.ts`.
- **Rules:**
  - Import turns channel items into real local decks and cards, or real courses through the curriculum import path (DISC-502).
  - `refreshSubscriptionManifestView` keeps the local manifest view current before import decisions.
  - `applyAllPendingVersions` applies queued channel versions in order; import never applies a partial version.
  - Imported content carries its provenance so updates from the channel can re-apply without duplication (idempotent re-import).
- **Acceptance:**
  - [ ] Importing a channel deck yields local cards in a local deck.
  - [ ] Re-importing the same version changes nothing.
  - [ ] Pending versions apply in order.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channel-import.test.ts` shipped.
- **Dependencies:** DISC-531, DISC-502.
- **Notes:** Import is where channel content becomes the user's own data; idempotency is what makes "apply updates" safe to repeat.

### DISC-533 Share channel publish contract

- **What it does:** tests/share-channel-publish.test.ts (145 lines) pins publishing: `publishCourseAsChannel` and the deck-to-channel path, with manifest verification.
- **Repo placement:** `packages/db/tests/share-channel-publish.test.ts` over the publish repo.
- **Rules:**
  - Publishing a course builds a channel whose manifest passes the real `verifyManifest` from core; an invalid manifest cannot be published.
  - Course payloads conform to `lhcfCourseSchema`; publish validates before writing anything.
  - The deck path uses `findOrCreateDeck` and `createBasicCards`, so published decks are ordinary decks the publisher can keep using.
  - Publishing is a local operation producing a shareable artifact; nothing leaves the device in this layer.
- **Acceptance:**
  - [ ] A published channel's manifest verifies.
  - [ ] An invalid course payload is rejected before any write.
  - [ ] The source deck remains fully usable after publishing.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channel-publish.test.ts` shipped.
- **Dependencies:** DISC-531, DISC-502.
- **Notes:** Verify-at-publish keeps bad manifests from ever entering the ecosystem; verification at subscribe (DISC-457) is the second gate, not the only one.

### DISC-534 Share channel collections contract

- **What it does:** tests/share-channel-collections.test.ts (61 lines) pins collections: named bundles of channels with CRUD through the repos.
- **Repo placement:** `packages/db/tests/share-channel-collections.test.ts` over the collection repos.
- **Rules:**
  - `createCollection` and `upsertCollectionChannel` from core build the collection and its channel membership; `saveCollection`, `getCollection`, `listCollections`, and `deleteCollection` persist and read them.
  - Collections reference channels by id; deleting a collection never deletes the channels it listed.
  - Round trips are exact: a saved collection reads back with its membership intact.
  - The suite uses the standard in-memory database harness.
- **Acceptance:**
  - [ ] A collection with channels round-trips.
  - [ ] Deleting a collection leaves its channels subscribed.
  - [ ] Listing reflects saves and deletes immediately.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channel-collections.test.ts` shipped.
- **Dependencies:** DISC-531.
- **Notes:** Collections are how channels get shared as curricula rather than one deck at a time.

### DISC-535 Share channel host proposals contract

- **What it does:** tests/share-channel-host-proposals.test.ts (136 lines) pins hosted channels and the proposal workflow: host, list, get, publish versions, propose, decide.
- **Repo placement:** `packages/db/tests/share-channel-host-proposals.test.ts` over the hosting repos.
- **Rules:**
  - `hostChannel` marks a channel as hosted; `listHostedChannels` and `getHostedChannel` read hosting state.
  - `publishHostedChannelVersion` adds a version to a hosted channel; versions are ordered and immutable once published.
  - `createChannelProposal` records a subscriber's proposed change; `decideChannelProposal` records the host's accept or decline.
  - Proposals are records with outcomes, not direct edits: a declined proposal changes nothing in the channel.
- **Acceptance:**
  - [ ] A hosted channel lists and reads correctly.
  - [ ] A decided proposal records its outcome.
  - [ ] A declined proposal leaves channel content untouched.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channel-host-proposals.test.ts` shipped.
- **Dependencies:** DISC-531, DISC-533.
- **Notes:** Proposals as records keep collaboration auditable; the channel's history shows every suggestion and its fate.
