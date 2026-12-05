# Platform persistence: db repositories D (exposure, focus extras, focus lock, FSRS, GKT)

**Status:** reachable - `packages/db/src/repos/exposure.ts` exists and the import graph reaches it; `packages/db/tests/fsrs-repo.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{exposure,focus-extras,focus-lock,fsrs,gkt}.ts` (read this session).

### PLAT-1301 Ambient exposure ledger contract

- **What it does:** repos/exposure.ts (191 lines) persists incidental encounters of vocabulary and technical terms across reading, notes, and lessons, and computes promotion eligibility at read time.
- **Repo placement:** `packages/db/src/repos/exposure.ts` over the append-only exposureEvents table, with promotion logic in `@learning-hub/core/exposure`.
- **Rules:**
  - exposure_events is append-only: every row is one encounter; rollups (counts, distinct days) are computed at read time so the core promotion rule stays the single source of truth.
  - recordExposure normalizes the token first and throws on a blank normalized token.
  - findCardFronts checks which normalized keys already exist as a basic card front (case-folded, trimmed json_extract of content.basic.front) so promotion is never offered for a word the learner already has as a card; empty input returns an empty set with no query.
  - Encounter sources are exactly reading, note, or lesson; the default is reading.
  - Reads bound through rowLimit (PLAT-1031).
- **Acceptance:**
  - [ ] A blank-after-normalization token is rejected, not stored.
  - [ ] Promotion eligibility matches the core threshold for the same encounter history.
  - [ ] A word already present as a basic card front reports isAlreadyCard.
- **Baseline:** [x] Implemented: `packages/db/src/repos/exposure.ts` shipped.
- **Dependencies:** PLAT-1031, PLAT-1267.
- **Cross-references:** DISC-626 pins the test file.
- **Notes:** The header cites Waring and Nation on spaced encounters as the repo's framework note, recorded here as a descriptive fact.

### PLAT-1302 Focus extras repository contract

- **What it does:** repos/focus-extras.ts (262 lines) persists the distraction blocklist (apps, sites, habits), structured routines (morning and evening rituals), and their time-boxed steps.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` over distractionApps, routines, and routineSteps with pendingTombstone sync deletes.
- **Rules:**
  - Distraction entries carry a unique name; createDistractionApp returns null on a duplicate name (onConflictDoNothing) instead of throwing or duplicating.
  - Kinds are exactly app, website, or habit; the default is app.
  - Routines are stored with their ordered, minute-boxed steps and hydrate as RoutineWithSteps.
  - Deletes tombstone through pendingTombstone so a blocklist edit syncs (DISC-461).
- **Acceptance:**
  - [ ] Creating a duplicate distraction name returns null and no row.
  - [ ] A routine round-trips with steps in declared order and minutes.
  - [ ] A deleted distraction or routine tombstones for sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/focus-extras.ts` shipped.
- **Dependencies:** DISC-461, PLAT-1031.
- **Cross-references:** DISC-1165 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-510 pins the test file.
- **Notes:** Unique-name-as-no-op keeps the blocklist UI idempotent under retries and double taps.

### PLAT-1303 Max Focus session repository contract

- **What it does:** repos/focus-lock.ts (1084 lines) coordinates active Max Focus session state, commitment-lock early exits with a mandatory 60-second cooldown and reflection, allowlists, and companion extension bridge pairing.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` over focusSessions, focusAllowlists, focusBridge, and frictionEvents, using core exitGate, normalizeDomain, and normalizeExeName.
- **Rules:**
  - An open session is one with completed false and endedAt null; an early-exited or abandoned session has endedAt set and is never open again, even with completed still false.
  - closeExpiredMaxSession closes a lock whose time ran out while the app was closed: it ends at the earlier of lockedUntil and hardCapAt (the repo's M2-03 absolute ceiling), stamps state ended and exitReason timer for the report card, and never grants completion or XP, which only come through the session-end route.
  - Early exit from a commitment lock passes the core exitGate with a mandatory 60-second cooldown and reflection.
  - Bridge pairing tokens are generated with crypto.getRandomValues and encoded Base64URL.
  - XP and streak updates route through the shared awardXp and updateStreakInTx, not local writers.
- **Acceptance:**
  - [ ] A timer-expired unattended session closes uncompleted with the earlier end timestamp.
  - [ ] At most one session is open at a time.
  - [ ] An early exit before cooldown elapses is refused by the gate.
- **Baseline:** [x] Implemented: `packages/db/src/repos/focus-lock.ts` shipped.
- **Dependencies:** PLAT-1282, DISC-461, DISC-449.
- **Notes:** XP is granted on completion only through the end route, so a crashed app cannot quietly award a session nobody finished. The M2-03 ticket number is the repo's own internal reference, recorded descriptively.

### PLAT-1304 FSRS optimization and undo repository contract

- **What it does:** repos/fsrs.ts (482 lines) is the shared FSRS-6 surface for web handlers, MCP tools, CLI, and headless server: optimization, evaluation, rescheduling, and append-only undo.
- **Repo placement:** `packages/db/src/repos/fsrs.ts` over revlog, revlogUndos, cards, decks, and userSettings, with all math in `@learning-hub/core` (optimizeFsrsWeights, evaluateFsrsWeights, rescheduleCardHistory, buildSession).
- **Rules:**
  - loadActiveRevlogs returns only non-undone revlog rows (a NOT EXISTS against revlog_undos), globally or scoped to one deck, ordered by reviewedAt then id, so every host optimizes on identical history.
  - Undo stores a full PreReviewSnapshot of the card's FSRS fields (due, stability, difficulty, elapsedDays, scheduledDays, reps, lapses, state, lastReview, learningStep) and restores it transactionally; undo history is append-only.
  - Optimization and evaluation call the pure core functions; the repo loads, persists weights and settings, and labels results.
  - Missing cards and invalid inputs surface as CardNotFoundError and ValidationError from review-service, not ad hoc throws.
- **Acceptance:**
  - [ ] An undone review never feeds optimization on any host.
  - [ ] Undo restores every snapshotted field to its pre-review value.
- **Baseline:** [x] Implemented: `packages/db/src/repos/fsrs.ts` shipped.
- **Dependencies:** DISC-330, DISC-800, PLAT-994.
- **Notes:** Same one-definition pattern as DISC-800: the queries that used to drift between hosts live here once.

### PLAT-1305 Graph knowledge tracing repository contract

- **What it does:** repos/gkt.ts (150 lines) persists the concept DAG (nodes with Bayesian tracing probabilities and prerequisite edges) used by graph knowledge tracing.
- **Repo placement:** `packages/db/src/repos/gkt.ts` over conceptDagNodes and conceptDagEdges with core edgesWithinNodes.
- **Rules:**
  - upsertConceptDagNode keys on the node id and defaults masteryProb 0.1, slipProb 0.1, guessProb 0.2, transitProb 0.15 on first insert; conflict updates touch only title and description, never learned probabilities.
  - addConceptDagEdge keys on the (prerequisiteId, dependentId) pair and updates only weight on conflict.
  - All multi-row mutations run inside withTransaction (DISC-449).
- **Acceptance:**
  - [ ] Re-upserting a known node preserves its learned probabilities.
  - [ ] Re-adding an edge updates weight without duplicating the edge.
- **Baseline:** [x] Implemented: `packages/db/src/repos/gkt.ts` shipped.
- **Dependencies:** DISC-449, DISC-665.
- **Notes:** Conflict-target discipline is what lets course content be re-imported without wiping the learner's tracing state.
