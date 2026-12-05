# Db test contracts: channel analytics, RIF sync, cognitive expansion repos

**Status:** reachable - `packages/db/src/repos/share-channels.ts` exists and the import graph reaches it; `packages/db/tests/share-channels-repo.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/tests/{share-channel-analytics,retrieval-forgetting-sync,cognitive-expansion-repos}.test.ts` (read this session).

### DISC-536 Share channel analytics contract

- **What it does:** tests/share-channel-analytics.test.ts (128 lines) pins `hostedChannelAnalytics`: the host's view of how a hosted channel is doing.
- **Repo placement:** `packages/db/tests/share-channel-analytics.test.ts` over the analytics read path.
- **Rules:**
  - Analytics derive from recorded channel activity (proposals, versions, subscription events); no separate analytics writes exist to drift from the record.
  - The analytics read is host-scoped: a host sees analytics for channels they host.
  - The suite exercises the full path: createChannel, hostChannel, publishHostedChannelVersion, createChannelProposal, decideChannelProposal, then asserts the derived analytics.
  - Counts reflect the underlying records exactly; a recorded proposal moves the numbers.
- **Acceptance:**
  - [ ] A decided proposal appears in analytics.
  - [ ] A published version appears in analytics.
  - [ ] Analytics equal a manual count of the records.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channel-analytics.test.ts` shipped.
- **Dependencies:** DISC-535.
- **Notes:** Derived analytics only; the moment analytics get their own writable counters, they lie.

### DISC-537 Channel sync store and manifest view contract

- **What it does:** the DbChannelSyncStore plus `refreshSubscriptionManifestView` (seen across share-channels-repo and share-channel-import suites) pin how subscription manifests are persisted and refreshed locally.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`, tested by `packages/db/tests/share-channels-repo.test.ts` and `share-channel-import.test.ts`.
- **Rules:**
  - The manifest view is a local, refreshed projection of the subscription's manifest; refresh rewrites the projection, never the source manifest.
  - The store persists per-subscription local items and versions so `applyAllPendingVersions` can resume after a restart.
  - Refresh is idempotent: refreshing twice from the same manifest leaves the same view.
  - The view is what import and UI surfaces read; they never parse the raw manifest themselves.
- **Acceptance:**
  - [ ] A refreshed view matches the manifest it came from.
  - [ ] Pending versions survive a simulated restart.
  - [ ] Double refresh is a no-op.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channels-repo.test.ts` and `share-channel-import.test.ts` shipped.
- **Dependencies:** DISC-531, DISC-532.
- **Notes:** Projection-versus-source separation is what lets a manifest update without losing local apply state.

### DISC-538 Channel test transport and coordinator harness

- **What it does:** the `InMemoryChannelTransport` plus `SyncCoordinator` harness (used in share-channels-repo.test.ts) pins that the db store slots into the core coordination loop without special cases.
- **Repo placement:** `packages/db/tests/share-channels-repo.test.ts` over `@learning-hub/core` coordination.
- **Rules:**
  - The transport in tests is in-memory: publish and subscribe move bytes between store instances with no network.
  - The coordinator drives the db store through the same calls it uses for the core in-memory store; the db store adds persistence, not new semantics.
  - Multi-device channel scenarios are two coordinators over one transport; assertions compare their converged state.
  - The harness is the reference for how production transports plug in: same coordinator, different transport.
- **Acceptance:**
  - [ ] Two coordinators converge on the same channel state.
  - [ ] The db store needs no coordinator special cases.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channels-repo.test.ts` shipped.
- **Dependencies:** DISC-531.
- **Notes:** Transport independence is the design point: channels work over local sync, shared folders, or a server without the store caring.

### DISC-539 Retrieval-induced forgetting sync round trip

- **What it does:** tests/retrieval-forgetting-sync.test.ts (120 lines) pins the two-device backup/merge round trip for the RIF tables.
- **Repo placement:** `packages/db/tests/retrieval-forgetting-sync.test.ts` over `src/backup.ts` and `src/sync.ts`.
- **Rules:**
  - Standard two-device in-memory harness: schema plus migrations on both, `backupAll` from one, `mergeBackup` into the other.
  - Dismissals and audit rows merge across devices without duplication; repeated merges are idempotent.
  - The dismissal cap (DISC-526) reads merged state, so the suite pins that merged dismissals count correctly toward `RIF_MAX_DISMISSED`.
  - Tombstones propagate; a cleared dismissal does not resurrect.
- **Acceptance:**
  - [ ] A dismissal on device A appears on device B after merge.
  - [ ] Merged dismissal counts are the true union.
  - [ ] Double merge is a no-op.
- **Baseline:** [x] Implemented: `packages/db/tests/retrieval-forgetting-sync.test.ts` shipped.
- **Dependencies:** DISC-526, DISC-461, DISC-449.
- **Notes:** Cap-across-devices only works if merge unions correctly; this suite is what keeps the cap honest on multi-device installs.

### DISC-540 Cognitive expansion repository contract

- **What it does:** tests/cognitive-expansion-repos.test.ts (222 lines) pins the cognitive-expansion repos: concept DAG edges, dialectic debates, 3D palace scenes, telemetry, and TMR sleep-replay cues.
- **Repo placement:** `packages/db/tests/cognitive-expansion-repos.test.ts` over the cognitive-expansion repos.
- **Rules:**
  - `addConceptDagEdge` and `getConceptDag` maintain the concept DAG; edges persist and the graph reads back (cycle safety per DISC-513).
  - `getDialecticDebate` reads persisted dialectic debate state; debates survive sessions.
  - `getPalace3dScene` reads the persisted 3D palace scene; scene state is data, not UI memory.
  - `getRecentCognitiveTelemetry` reads recent telemetry rows; `getTmrCuesForSleepReplay` returns the cues selected for sleep replay.
  - All of it runs against a real temp database through initDb.
- **Acceptance:**
  - [ ] DAG edges persist and read back.
  - [ ] A debate resumes where it left off.
  - [ ] TMR cues reflect recorded telemetry.
- **Baseline:** [x] Implemented: `packages/db/tests/cognitive-expansion-repos.test.ts` shipped.
- **Dependencies:** DISC-513, DISC-460.
- **Notes:** These repos are the persistence half of the expansion routes (PLAT-1059); the routes are pinned separately.
