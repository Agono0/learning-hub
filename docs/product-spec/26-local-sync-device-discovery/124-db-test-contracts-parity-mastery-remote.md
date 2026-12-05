# Database test-encoded contracts: host parity, migrations, mastery and remote leagues

Grounded in `packages/db/tests/{repos-host-parity,migrations,mastery-service,league-remote,league-remote-queue,league-remote-sync}.test.ts` (headers and imports read this session).

### DISC-495 Host-parity repository tests

- **What it does:** tests/repos-host-parity.test.ts (743 lines) pins the shared query functions that MCP, CLI, and web hosts consume instead of carrying their own inline SQL.
- **Repo placement:** `packages/db/tests/repos-host-parity.test.ts`.
- **Rules:**
  - The covered functions are the parity surface: `repos/ideas.ideaSearch`, `repos/cards`, the focus-lock standard-session lifecycle, `repos/fsrs.dueQueue`, `repos/stats.dailyReviewsSeries`, `repos/knowledge-graph.graphOverview`, and `repos/workload`.
  - The in-memory fixture mirrors fsrs-repo.test.ts, and derived views are created exactly as production creates them, so the tested surface is the production schema plus views.
  - Parity means one implementation: a host-specific variant of any covered query is a defect this suite exists to prevent.
  - Each function's test asserts both shape and content against a known fixture, so a silent semantic change fails.
  - New shared queries join this suite when hosts adopt them; the suite is the parity registry.
- **Acceptance:**
  - [ ] Every listed function returns the pinned shape for the fixture.
  - [ ] DueQueue ordering matches FSRS due semantics exactly.
  - [ ] No host module carries inline SQL for a covered query (import-graph check).
- **Baseline:** [x] Implemented: `packages/db/tests/repos-host-parity.test.ts` shipped.
- **Dependencies:** DISC-443, PLAT-1019, DISC-360.
- **Notes:** This suite is where "host parity" stops being a slogan: the functions hosts share are the functions it pins.

### DISC-496 Migration registry test contract

- **What it does:** tests/migrations.test.ts (379 lines) pins the migration registry's structural rules through `assertMigrationOrder` and the runner.
- **Repo placement:** `packages/db/tests/migrations.test.ts`.
- **Rules:**
  - `assertMigrationOrder` fails on any registry that is not strictly increasing by id; registration order mistakes fail at test time, not on a user's database.
  - The suite exercises the runner against the full registry: a fresh database migrates cleanly from empty to current.
  - Every migration's steps are idempotent in the runner's context (DISC-478), verified across the whole registry, not per-migration only.
  - The context helpers (`createMigrationContext`) are tested directly: hasTable, hasColumn, addColumn return values, createIndex no-ops.
  - Registry integrity (DISC-479) is a tested property, not a review checklist item.
- **Acceptance:**
  - [ ] An out-of-order registry fails `assertMigrationOrder`.
  - [ ] An empty database reaches the current version through the runner.
  - [ ] A second full run applies zero migrations.
- **Baseline:** [x] Implemented: `packages/db/tests/migrations.test.ts` shipped.
- **Dependencies:** DISC-478, DISC-479, DISC-480.
- **Notes:** Whole-registry testing catches interactions between migrations that per-migration tests cannot see.

### DISC-497 Mastery service contract

- **What it does:** tests/mastery-service.test.ts pins the ONE canonical mastery path (the repo's rule 7): `applySkillResponse` drives BKT plus Elo for both curriculum practice (via executeReview) and exam submit.
- **Repo placement:** `packages/db/tests/mastery-service.test.ts`.
- **Rules:**
  - The end-to-end behavior freeze lives in apps/web/tests/mastery-golden.test.ts; this suite pins the service's own contract: direction of updates, event rows, exam-K versus review-K semantics, and the no-FSRS-side-effects invariant.
  - Direction of updates: a correct response moves mastery up, an incorrect one down, for both BKT and Elo components.
  - Event rows record every application; mastery changes are auditable from the event stream.
  - Exam-K and review-K differ deliberately: the suite pins each path's constants so a mix-up fails.
  - `applySkillResponse` never touches FSRS scheduling; mastery and scheduling are separate systems with separate state.
- **Acceptance:**
  - [ ] A correct answer increases and an incorrect answer decreases both mastery components.
  - [ ] Every application writes its event row.
  - [ ] A mastery update leaves the card's FSRS fields untouched.
- **Baseline:** [x] Implemented: `packages/db/tests/mastery-service.test.ts` shipped.
- **Dependencies:** DISC-462, DISC-365, DISC-489.
- **Cross-references:** Test-side pair of PLAT-1282 (canonical implementation entry); PLAT-1334 and DISC-1091 are duplicate implementation entries.
- **Notes:** The no-FSRS-side-effects invariant keeps two algorithms from fighting over one card.

### DISC-498 Remote league link and queue contracts

- **What it does:** tests/league-remote.test.ts and league-remote-queue.test.ts pin the remote league groundwork's local behavior: links, sequence bumps, and queue validation.
- **Repo placement:** `packages/db/tests/league-remote{,-queue}.test.ts`.
- **Rules:**
  - Bad input fails typed: `LeagueRemoteInputError` covers malformed links and mutations, distinct from storage errors.
  - `bumpSeqAtLeast` keeps the stored signing sequence monotonic: a lower or equal incoming value never moves it backwards.
  - `getRemoteLink` reads exactly what `linkRemoteLeague` wrote; the link round-trips through the real schema.
  - `enqueueLeagueMutation` validates against core's schema before storing; an invalid mutation never enters the queue.
  - Both suites run temp databases, so queue behavior is production behavior.
- **Acceptance:**
  - [ ] A malformed link fails with `LeagueRemoteInputError`.
  - [ ] A sequence bump to a lower value is a no-op.
  - [ ] An invalid mutation is rejected at enqueue, not at flush.
- **Baseline:** [x] Implemented: `packages/db/tests/league-remote{,-queue}.test.ts` shipped.
- **Dependencies:** DISC-430, DISC-431.
- **Notes:** Monotonic sequences are the anti-replay property; these tests pin it at the storage layer.

### DISC-499 Remote league sync test contract

- **What it does:** tests/league-remote-sync.test.ts pins the full remote sync flow end to end: linking, queueing, flushing, and state fetch, with a generated identity.
- **Repo placement:** `packages/db/tests/league-remote-sync.test.ts`.
- **Rules:**
  - The suite drives the real pipeline: `linkRemoteLeague`, `enqueueLeagueMutation`, `syncRemoteLeague`, `fetchRemoteState`, `loadLeagueQueue`, with a real generated identity key pair from core.
  - Replies read through `readBoundedReply` under `MAX_REMOTE_REPLY_BYTES` (DISC-457), with `remoteBase` resolving the authority URL.
  - Queue state persists in `leagueRemoteLinks` and `leagueRemoteQueues`; the suite asserts storage matches pipeline outcomes after each step.
  - `updateOnlineIdentity` participates so identity changes mid-link behave per the documented contract.
  - The suite complements the bounds suite (DISC-457): this one pins the happy path and state transitions, that one pins the limits.
- **Acceptance:**
  - [ ] A linked, queued, and flushed mutation leaves the queue empty and the sequence advanced.
  - [ ] State fetch after flush reflects the pushed mutation.
  - [ ] An identity update mid-link follows the documented behavior.
- **Baseline:** [x] Implemented: `packages/db/tests/league-remote-sync.test.ts` shipped.
- **Dependencies:** DISC-431, DISC-457, DISC-498.
- **Notes:** Happy-path pinning matters as much as bounds: a regression that breaks flush entirely only shows here.
