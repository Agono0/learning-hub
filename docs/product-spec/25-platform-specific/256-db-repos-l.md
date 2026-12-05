# Platform Spec Entries - DB Repositories L

**Status:** reachable - `packages/db/src/repos/share-channel-host.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-import.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 150, file 1 of 3: packages/db repositories (share-channel-host, share-channel-import, share-channel-proposals, share-channel-publish, share-channels). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1690 Share channel host repository contract

What it does: Local channel hosting - persists ChannelManifests so this instance serves as a real channel host (HTTP transport fetches the manifest from it) and as the anchor for subscription pull requests. Manifests validate against core `ChannelManifestSchema` and updates compose through core `publishUpdate`.

Repo placement: `packages/db/src/repos/share-channel-host.ts` (100 lines).

Rules:

- Persisted manifests make this instance a real host: HTTP transport fetches the manifest from here.
- The host anchors subscription pull requests.
- Manifest validation via core `ChannelManifestSchema`; updates via core `publishUpdate`.

Acceptance:

- [x] ChannelManifests persist for local hosting
- [x] HTTP transport fetches manifests from this store
- [x] Core schema validation and `publishUpdate` composition used

Baseline: Implemented. Share channel host repository shipped in packages/db.

Dependencies: share-channels core DISC-1145; channel-host route DISC-839.

Notes: Hosting is a local capability: any instance can serve manifests without extra infrastructure.

### PLAT-1691 Share channel import repository contract

What it does: Shared Material Channels import execution - turns a subscription's local items into library artifacts (a reviewable deck or a curriculum course). Re-imports are idempotent: deck cards upsert by `sourceKey` so content refreshes in place while FSRS state survives; courses go through `importCurriculum`, which already re-imports by slug.

Repo placement: `packages/db/src/repos/share-channel-import.ts` (172 lines).

Rules:

- Import produces library artifacts: a reviewable deck or a curriculum course.
- Re-import is idempotent: deck cards upsert by `sourceKey`, refreshing content in place with FSRS state preserved.
- Course imports go through `importCurriculum` (slug-keyed idempotency).

Acceptance:

- [x] Subscription items import as deck or course
- [x] Deck re-imports upsert by `sourceKey` preserving FSRS state
- [x] Course imports reuse slug-keyed `importCurriculum`

Baseline: Implemented. Share channel import shipped in packages/db.

Dependencies: curriculum import DISC-1158; FSRS state PLAT-1583.

Notes: Preserving FSRS state across refreshes is the rule that makes subscriptions safe to re-sync.

### PLAT-1692 Share channel proposals repository contract

What it does: Channel proposals repository. Persists `ChannelProposal` rows (validated against the core schema) with status tracking, and applies proposal operations through core `applyProposalOperations`. IDs mint via `randomUUID`.

Repo placement: `packages/db/src/repos/share-channel-proposals.ts` (142 lines).

Rules:

- Proposals validate against core `ChannelProposalSchema`.
- Operations apply through core `applyProposalOperations`.
- Status typed via core `ChannelProposalStatus`; operations via core `ProposalOperation`.

Acceptance:

- [x] Proposals persist with core schema validation
- [x] Proposal operations applied via core helper
- [x] Status lifecycle typed from core

Baseline: Implemented. Share channel proposals shipped in packages/db.

Dependencies: share-channels core DISC-1145; channel proposals route DISC-841.

Notes: The proposal flow is how non-owners contribute to a hosted channel without write access.

### PLAT-1693 Share channel publish repository contract

What it does: Shared Material Channels publish-from-library - turns an existing deck or course into a channel (or a channel update) without hand-writing item JSON. The pure mapping lives in core (`share-channels/publish.ts`); this repo does the reads and composes `createChannel` / `publishUpdate`. Course lessons map via core `courseLessonsToChannelItems`.

Repo placement: `packages/db/src/repos/share-channel-publish.ts` (141 lines).

Rules:

- Publish sources are existing library artifacts (decks, courses), never hand-written item JSON.
- Pure mapping in core; the repo reads and composes `createChannel`/`publishUpdate`.
- Course lessons convert via core `courseLessonsToChannelItems`.

Acceptance:

- [x] Deck/course publish into channels or channel updates
- [x] Core publish mapping used; repo only reads and composes
- [x] `courseLessonsToChannelItems` for course conversion

Baseline: Implemented. Share channel publish shipped in packages/db.

Dependencies: share-channels core DISC-1145; channel publish route DISC-838.

Notes: No hand-written item JSON keeps published channels derivable from library truth.

### PLAT-1694 Share channels repository contract

What it does: Shared Material Channels repository - local persistence for lh-share/v2 subscriptions, mirrored items (with learner state), and the append-only sync-record log. Implements the core `ChannelSyncStore` contract so the SyncCoordinator can run against SQLite in every host (web, MCP, CLI, headless server). Writes go through raw SQL over the RawSqliteHandle so the store works on every driver variant.

Repo placement: `packages/db/src/repos/share-channels.ts` (325 lines).

Rules:

- Version tag lh-share/v2 for subscriptions and mirrored items.
- Mirrored items carry learner state locally.
- Sync-record log is append-only.
- Implements the core `ChannelSyncStore` contract for the SyncCoordinator in every host.
- Writes use raw SQL over RawSqliteHandle for driver portability.

Acceptance:

- [x] lh-share/v2 subscriptions and mirrored items with learner state persist
- [x] Append-only sync-record log
- [x] `ChannelSyncStore` contract implemented over raw SQL for all hosts

Baseline: Implemented. Share channels repository shipped in packages/db.

Dependencies: share-channels core DISC-1145 (contract owner); share-channel-sync in packages/db (coordinator side).

Cross-references: DISC-531 pins the test file.

Notes: Raw SQL over the shared handle is what lets the same store run on the wasm driver and the Node driver unchanged.

---

_Batch 150, file 1 of 3. Entries PLAT-1690 through PLAT-1694. Sources: packages/db/src/repos heads (share-channel-host.ts, share-channel-import.ts, share-channel-proposals.ts, share-channel-publish.ts, share-channels.ts), 2026-11-29._
