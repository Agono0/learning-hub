# Platform persistence: db repositories H (share channel analytics, collections, host, import, proposals)

**Status:** reachable - `packages/db/src/repos/share-channel-analytics.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-import.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/share-channel-{analytics,collections,host,import,proposals}.ts` (read this session).

### PLAT-1321 Channel analytics repository contract

- **What it does:** repos/share-channel-analytics.ts (95 lines) composes manifest-derived stats from core with this instance's proposal activity and sync outcomes for hosted channels and subscriptions.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts` over channelProposals and shareChannelSyncRecords with core manifestAnalytics.
- **Rules:**
  - hostedChannelAnalytics fails with a typed not-hosted error when the channel is not hosted here, never a partial answer.
  - Base analytics come from core manifestAnalytics over the hosted manifest; the repo only composes proposal counts by status and top contributors.
  - Top contributors rank authors by accepted proposals, most first, capped at 10.
- **Acceptance:**
  - [ ] Analytics for a non-hosted channel return ok false with the not-hosted error.
  - [ ] Proposal totals equal the per-status counts summed.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-analytics.ts` shipped.
- **Dependencies:** PLAT-1323, DISC-449.
- **Notes:** Manifest facts stay core's; instance facts stay local. The composition never blurs the two.

### PLAT-1322 Channel collections repository contract

- **What it does:** repos/share-channel-collections.ts (65 lines) is the local persistence for channel collections: named bundles of channels.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts` over channelCollections with core ChannelCollectionSchema.
- **Rules:**
  - Every write validates through ChannelCollectionSchema before insert; every read re-parses through it, so stored JSON is never trusted raw.
  - saveCollection upserts keyed on collection id, replacing collectionJson, title, ownerHandle, and updatedAt on conflict.
  - listCollections orders newest activity first and derives channelCount from the parsed JSON, not a stored counter.
  - deleteCollection reports not found when no row was affected.
- **Acceptance:**
  - [ ] An invalid collection payload is rejected before storage.
  - [ ] Deleting a missing collection returns the typed not-found error.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-collections.ts` shipped.
- **Dependencies:** PLAT-1323, PLAT-984.
- **Notes:** Schema-at-the-boundary on both read and write means a corrupted row fails loudly at read time instead of poisoning the UI.

### PLAT-1323 Channel host repository contract

- **What it does:** repos/share-channel-host.ts (100 lines) persists ChannelManifests so this instance serves as a real channel host: HTTP transport fetches the manifest from it, and subscriptions anchor their pull requests here.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts` over shareChannelManifests with core ChannelManifestSchema and publishUpdate.
- **Rules:**
  - hostChannel validates the manifest through ChannelManifestSchema and refuses an already-hosted channelId with a typed error.
  - Manifests persist as validated JSON; reads re-parse through the schema.
  - publishHostedChannelVersion applies core publishUpdate so version increments and changelogs follow the one core definition.
  - listHostedChannels orders by newest activity and derives title and currentVersion from the parsed manifest.
- **Acceptance:**
  - [ ] Hosting a duplicate channelId fails without touching the stored manifest.
  - [ ] A published version increments through core publishUpdate semantics.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-host.ts` shipped.
- **Dependencies:** PLAT-984, DISC-449.
- **Notes:** One instance can host many channels; hosting is local state, so any device can be a publisher with no server account.

### PLAT-1324 Channel import repository contract

- **What it does:** repos/share-channel-import.ts (172 lines) turns a subscription's local items into library artifacts: a reviewable deck or a curriculum course.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts` with core channelItemsToDeckCards, channelItemsToCourseSpec, channelCardSourceKey, and channelDeckName, composing findOrCreateDeck and importCurriculum.
- **Rules:**
  - Re-imports are idempotent: deck cards upsert by channelCardSourceKey so content refreshes in place while FSRS state survives; courses go through importCurriculum, which re-imports by slug (DISC-803).
  - Payload issues surface as typed PayloadIssue entries in the result, not silent drops.
  - The minimal manifest view reconstructs from the stored subscription row with explicit fallbacks (title, authorHandle unknown, version from seenVersion falling back to localVersion).
  - Results carry created and updated counts separately so refresh visibility is exact.
- **Acceptance:**
  - [ ] Re-importing a channel updates cards in place and preserves their FSRS state.
  - [ ] A payload issue appears in issues, not in the deck.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-import.ts` shipped.
- **Dependencies:** DISC-803, PLAT-1326, DISC-797.
- **Notes:** Idempotency here is what makes "pull updates" a safe habit instead of a destructive one.

### PLAT-1325 Channel proposals repository contract

- **What it does:** repos/share-channel-proposals.ts (142 lines) persists community proposals against hosted channels and applies accepted ones through core.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts` over channelProposals with core ChannelProposalSchema and applyProposalOperations, composing getHostedChannel and publishHostedChannelVersion.
- **Rules:**
  - createChannelProposal requires the channel to be hosted here and dry-runs the operations through applyProposalOperations against the current manifest before persisting; a failing dry run stores nothing.
  - Proposals carry a randomUUID id, the manifest's currentVersion as baseVersion, and start open.
  - Row-to-proposal conversion re-parses through ChannelProposalSchema, including the optional acceptedVersion.
  - Accepting a proposal publishes through publishHostedChannelVersion (PLAT-1323), so version math is core's.
- **Acceptance:**
  - [ ] A proposal whose operations fail the dry run is rejected before insert.
  - [ ] An accepted proposal advances the hosted channel by exactly the core publish semantics.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-proposals.ts` shipped.
- **Dependencies:** PLAT-1323, PLAT-984.
- **Notes:** baseVersion pinning makes stale proposals detectable: the review sees exactly which version the author edited against.
