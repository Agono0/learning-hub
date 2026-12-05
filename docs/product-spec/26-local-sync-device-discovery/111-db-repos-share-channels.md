# Database repositories: shared material channels

**Status:** reachable - `packages/db/src/repos/share-channel-host.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-import.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{share-channels,share-channel-host,share-channel-publish,share-channel-import,share-channel-proposals}.ts` (headers and bodies read this session).

### DISC-434 Share channels sync store

- **What it does:** repos/share-channels.ts is the local persistence for lh-share/v2: subscriptions, mirrored items with learner state, and the append-only sync-record log, implementing core's `ChannelSyncStore` so the SyncCoordinator runs against SQLite in every host.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`.
- **Rules:**
  - One store contract, every host: web, MCP, CLI, and headless server all run the same SyncCoordinator against this store; a host-specific fork of the sync logic is a defect.
  - Writes go through raw SQL over the `RawSqliteHandle` so the store works identically on both drivers (better-sqlite3 and the wasm driver), the same pattern as sync-meta.
  - Subscriptions, local items, and sync records are the core types (`Subscription`, `LocalItem`, `SyncRecord`); the store validates against core, and `InMemoryChannelSyncStore` remains the reference implementation for tests.
  - Payload hashing uses core's `canonicalJson` plus `sha256Hex`; a second canonicalization in the repo would fork content addressing.
  - The sync-record log is append-only; corrections are new records, never edits.
  - Dashboard reads join subscriptions with manifest fields; the joined row is a read model, not a stored entity.
- **Acceptance:**
  - [ ] The SyncCoordinator completes a full sync against this store under both drivers.
  - [ ] A mirrored item's payload hash equals core's canonical hash of the payload.
  - [ ] The sync-record log gains rows only by append.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channels.ts` shipped.
- **Dependencies:** DISC-374, DISC-386 (the sync store pattern it mirrors), DISC-423.
- **Notes:** Raw SQL (not drizzle) is deliberate here: driver parity matters more than query-builder comfort for this store.

### DISC-435 Local channel hosting

- **What it does:** repos/share-channel-host.ts persists ChannelManifests so this instance serves as a real channel host: the HTTP transport fetches manifests from it, and it anchors subscription pull requests.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts`.
- **Rules:**
  - Hosting a channel validates the manifest against core's `ChannelManifestSchema` before persisting; an invalid manifest never reaches the table.
  - `hostChannel` fails when the channelId is already hosted; hosting is an identity claim, not an upsert.
  - Updates go through core's `publishUpdate`, which bumps the manifest correctly; the repo never hand-edits manifest versions.
  - Manifests parse from stored JSON through the schema on every read; a corrupted stored manifest fails loudly at read, not silently downstream.
  - Hosting is local-first: no account, no relay, no cost; another instance subscribes over the HTTP transport against this host.
- **Acceptance:**
  - [ ] Hosting the same channelId twice returns a failure, not a second row.
  - [ ] A manifest update via `publishUpdate` increments the version exactly once.
  - [ ] A tampered stored manifest fails schema validation on read.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-host.ts` shipped.
- **Dependencies:** DISC-434; PLAT-951 (the transport that fetches from this host).
- **Notes:** Host-and-subscribe symmetry is what makes channels work without any server.

### DISC-436 Publish from library

- **What it does:** repos/share-channel-publish.ts turns an existing deck or course into a channel (or a channel update) without hand-writing item JSON.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`.
- **Rules:**
  - The pure mapping lives in core (`deckCardsToChannelItems`, `courseLessonsToChannelItems`, `diffPublishableItems`); the repo only reads library rows and composes `createChannel` or `publishUpdate`.
  - Publishing a deck reads its cards into core's `PublishableCard` shape; publishing a course goes through `exportCurriculum` into `PublishableLesson` shapes.
  - Updates diff against the previously published items with core's diff, so a re-publish of an unchanged library produces no spurious version bump.
  - Channel visibility is core's `ChannelVisibility`; the repo stores the choice, it does not reinterpret it.
  - Publishing creates artifacts; it never mutates the source deck or course.
- **Acceptance:**
  - [ ] A published deck's channel items match core's mapping of the same cards.
  - [ ] Re-publishing an unchanged course produces no new version.
  - [ ] Publishing leaves the source deck's cards untouched.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-publish.ts` shipped.
- **Dependencies:** DISC-435, DISC-381, DISC-391.
- **Notes:** The no-spurious-version rule keeps subscribers from re-pulling identical content.

### DISC-437 Channel import execution

- **What it does:** repos/share-channel-import.ts turns a subscription's local items into library artifacts: a reviewable deck or a curriculum course.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`.
- **Rules:**
  - Re-imports are idempotent: deck cards upsert by core's `channelCardSourceKey`, so content refreshes in place while FSRS state survives; a re-import never resets scheduling.
  - Courses import through `importCurriculum`, which already re-imports by slug; channel import reuses that path rather than inventing a second course importer.
  - Item-to-artifact mapping is core's (`channelItemsToDeckCards`, `channelItemsToCourseSpec`, `channelDeckName`); the repo performs writes only.
  - Deck creation goes through the shared `findOrCreateDeck`; a channel never spawns duplicate decks.
  - Payload issues surface as core's `PayloadIssue` list; a broken item skips with an issue, never aborts the whole import.
- **Acceptance:**
  - [ ] Re-importing an updated channel refreshes card content with FSRS state intact.
  - [ ] Re-importing an unchanged channel creates no new cards, decks, or courses.
  - [ ] A payload with one broken item imports the rest and reports the issue.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-import.ts` shipped.
- **Dependencies:** DISC-434, DISC-381, DISC-391, DISC-360.
- **Notes:** Idempotency by sourceKey is what makes "sync then re-import" safe to run on a schedule.

### DISC-438 Channel proposals

- **What it does:** repos/share-channel-proposals.ts persists proposals against hosted channels: a subscriber suggests changes, the host reviews, and acceptance publishes a new channel version.
- **Repo placement:** `packages/db/src/repos/share-channel-proposals.ts`.
- **Rules:**
  - Proposals validate against core's `ChannelProposalSchema` on every read (`rowToProposal`); a row that fails the schema never reaches callers.
  - Proposal operations are core's `ProposalOperation` set, applied through core's `applyProposalOperations`; the repo stores proposals, it does not implement the operation semantics.
  - Accepting a proposal publishes through `publishHostedChannelVersion` on the host side, so acceptance and versioning stay one atomic path.
  - Proposal status moves through core's `ChannelProposalStatus` set; there is no out-of-band "accepted" flag.
  - Proposal ids come from `node:crypto` randomUUID; proposals list newest first.
- **Acceptance:**
  - [ ] A proposal round-trips through the schema with operations intact.
  - [ ] Accepting a proposal bumps the hosted channel version exactly once.
  - [ ] A row with an unknown operation fails schema validation on read.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-proposals.ts` shipped.
- **Dependencies:** DISC-435, DISC-434.
- **Notes:** Proposals let subscribers contribute without write access to the host; the host's accept is the only path to a new version.
