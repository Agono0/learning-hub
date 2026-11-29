# Database repositories: channel analytics, collections, retrieval guard, visual and workload

Grounded in `packages/db/src/repos/{share-channel-analytics,share-channel-collections,retrieval-forgetting,visual,workload}.ts` (headers and bodies read this session).

### DISC-439 Channel analytics composition

- **What it does:** repos/share-channel-analytics.ts builds channel analytics: manifest-derived stats from core, composed with this instance's own tables for proposal activity and sync outcomes.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`.
- **Rules:**
  - Manifest statistics come from core's `manifestAnalytics`; the repo never recomputes item counts or content stats from raw JSON.
  - Local composition adds what only this instance knows: proposal totals by status for hosted channels, and sync outcomes for subscriptions.
  - Proposal stats break down as total, open, accepted, and declined, plus `topContributors`: authors with at least one accepted proposal, ordered most accepted first.
  - Analytics are read-time composition over `channelProposals` and `shareChannelSyncRecords`; no analytics rows are stored.
  - The hosted-channel side reads through `getHostedChannel`, so analytics for a channel not hosted here fail the same way hosting reads do.
- **Acceptance:**
  - [ ] Manifest stats equal core's `manifestAnalytics` for the same manifest.
  - [ ] Top contributors order by accepted count, descending.
  - [ ] No analytics query writes to any table.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-analytics.ts` shipped.
- **Dependencies:** DISC-435, DISC-438, DISC-434.
- **Notes:** Read-time composition keeps analytics correct by construction; there is no cached count to go stale.

### DISC-440 Channel collections store

- **What it does:** repos/share-channel-collections.ts persists channel collections: named groups of channels, validated against the core schema on every boundary.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`.
- **Rules:**
  - Every stored collection is core's `ChannelCollection`, validated with `ChannelCollectionSchema` at save and at read; no repo-local collection shape.
  - `saveCollection` is create-or-replace keyed by the collection id; re-saving an id replaces the stored JSON wholesale.
  - Collections list newest first.
  - A corrupted stored JSON fails schema validation on read instead of propagating a half-parsed collection.
  - Collections are local organization; they carry no learning state and nothing about them syncs by themselves.
- **Acceptance:**
  - [ ] Saving a collection twice under one id leaves one row with the latest content.
  - [ ] A tampered stored collection fails validation on read.
  - [ ] Listing returns newest first.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-collections.ts` shipped.
- **Dependencies:** DISC-434.
- **Notes:** Create-or-replace keeps the API small; partial updates are just saves of the full collection.

### DISC-441 Retrieval-induced forgetting guard

- **What it does:** repos/retrieval-forgetting.ts runs the retrieval-induced-forgetting audit: it reads cards and recent reviews, executes the pure audit in core, and stores only audit summaries and dismissals.
- **Repo placement:** `packages/db/src/repos/retrieval-forgetting.ts`.
- **Rules:**
  - The repo never writes cards, schedules, or reviews: the audit is advisory, and its outputs are summaries (`rifAudits`) and user dismissals (`rifDismissals`).
  - All analysis is core's: `RIF_DEFAULTS`, `cardCueTarget`, `expandSession`, `interleaveByCluster`, `rescueQueue`, `runAudit`, `summarizeAudit`; the repo maps rows into core's `RifCard` and `RifReview` shapes.
  - Review history includes undos (`revlogUndos`) so an undone review does not count as practice.
  - Dismissals hide a finding without changing the underlying data; a dismissed finding can reappear only if the dismissal is removed.
  - Audit inputs respect the core defaults unless the caller overrides them explicitly.
- **Acceptance:**
  - [ ] Running the audit twice without new reviews produces the same findings.
  - [ ] An undone review is absent from the audit's practice evidence.
  - [ ] Dismissing a finding removes it from the next report while leaving cards and revlog untouched.
- **Baseline:** [x] Implemented: `packages/db/src/repos/retrieval-forgetting.ts` shipped.
- **Dependencies:** DISC-381, DISC-360, DISC-423 (the same audit-not-mutate doctrine).
- **Notes:** The write-nothing-but-summaries boundary is the trust contract: the guard can never damage scheduling.

### DISC-442 Visual learning repository

- **What it does:** repos/visual.ts covers visual learning: mind-maps, batch occlusion card generation, and storage of handwritten review attempt images.
- **Repo placement:** `packages/db/src/repos/visual.ts`.
- **Rules:**
  - Card generation is core's mapping: `mindmapToCards` turns a `MindmapData` tree into cards, and `expandOcclusionToCards` turns an `ExpandOcclusionInput` into occlusion cards; the repo persists the results.
  - Batch generation runs in one `withTransaction`; a partial batch of cards never exists.
  - Handwritten attempts store as images in `cardAttemptImages`, linked to the card; the attempt is evidence, not grading input, unless a grader consumes it.
  - Mind-maps list by `updatedAt` descending; the map's node structure is core's `MindmapNode` type, stored as data, not flattened.
  - Deletes across mind-maps and generated cards register `pendingTombstone` rows.
- **Acceptance:**
  - [ ] A mind-map generates exactly the cards core's mapping produces for that tree.
  - [ ] A failed batch generation writes no cards at all.
  - [ ] Deleting a mind-map syncs its removal.
- **Baseline:** [x] Implemented: `packages/db/src/repos/visual.ts` shipped.
- **Dependencies:** DISC-381, DISC-382, DISC-358.
- **Notes:** Keeping generation pure in core is what makes generated decks reviewable before save: the same mapping renders the preview.

### DISC-443 Workload projection and due shifts

- **What it does:** repos/workload.ts is the unsuspended-card workload projection and the transactional due-date shifts that the forecast, balance, and catch-up tools on every host share.
- **Repo placement:** `packages/db/src/repos/workload.ts`.
- **Rules:**
  - One definition, every host: the MCP tool and the CLI command previously carried verbatim duplicates of the card select and the two due-shift transactions; both now consume this repo, and any future host must too.
  - The projection maps unsuspended cards to core's `WorkloadCardItem`, with `intervalDays` taken from `scheduledDays` and zeros where FSRS state is unset.
  - There is no implicit row cap on the projection; callers pass `limit` to sample, and omitting it means the full set.
  - Both shifts (`balanceWorkload`, `catchUpBacklog`) write row by row inside `withTransaction`; the repo's own header cites the repo's transaction rule (Hard Rule 6) for this, recorded here as the repo's stated convention.
  - Shifts move `due` only; no other scheduling field changes, so FSRS state survives a rebalance.
- **Acceptance:**
  - [ ] MCP and CLI produce identical balance results for the same database.
  - [ ] A projection with no limit returns every unsuspended card.
  - [ ] A crash mid-shift leaves all due dates unchanged.
- **Baseline:** [x] Implemented: `packages/db/src/repos/workload.ts` shipped.
- **Dependencies:** DISC-360, DISC-374, DISC-419 (forecast surfaces).
- **Notes:** The deduplication history is why this file exists; keep host code free of its own card selects.
