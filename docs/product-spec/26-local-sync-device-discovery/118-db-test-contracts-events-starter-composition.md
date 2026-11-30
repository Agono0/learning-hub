# Database test-encoded contracts: review events, starter pack, channel composition, hermeticity

Grounded in `packages/db/tests/{review-events,starter,share-channel-composition,sync,review-service}.test.ts` (headers and bodies read this session).

### DISC-469 Review event publication contract

- **What it does:** tests/review-events.test.ts verifies the plugin extension-point contract of the review engine (docs/plugins.md): reviews publish their events on the shared event bus.
- **Repo placement:** `packages/db/tests/review-events.test.ts`.
- **Rules:**
  - Every committed card publishes `review.completed`; the wrapping transaction publishes `review.batch.completed` once.
  - Events go out on core's shared `eventBus` with the typed `HubEventMap` payloads; there is no second notification channel.
  - Order is card order within the batch, and each event carries the committed payload (post-transaction state), not the pre-commit input.
  - A rolled-back review publishes nothing: events follow commit, not attempt.
  - Plugins consume these events as their only review hook; adding a side channel breaks the extension-point contract.
- **Acceptance:**
  - [ ] A three-card batch emits three `review.completed` events in card order plus one `review.batch.completed`.
  - [ ] A failed batch emits no events.
  - [ ] Payloads equal the committed database state.
- **Baseline:** [x] Implemented: `packages/db/tests/review-events.test.ts` shipped.
- **Dependencies:** DISC-360, DISC-462; PLAT-953 (the plugin host consuming the bus).
- **Notes:** The bus contract is what lets plugins react to learning without the review engine knowing plugins exist.

### DISC-470 Starter catalog install contract

- **What it does:** tests/starter.test.ts pins the starter catalog: status reporting, listing, and installation of the bundled starter courses.
- **Repo placement:** `packages/db/tests/starter.test.ts`.
- **Rules:**
  - The API is `getStarterCatalogStatus`, `getStarterCourses`, and `installStarterPack` from src/starter-catalog.ts.
  - Installed content validates with core's `validateLhcf`; the starter pack must pass the same validation as any imported curriculum file.
  - Installation is idempotent: installing twice does not duplicate courses.
  - Status distinguishes not-installed, installed, and partially installed states so the UI can offer completion, not just installation.
  - Tests build real in-memory databases through the DDL and migration path, so catalog content installs against the production schema.
- **Acceptance:**
  - [ ] Every starter course validates under `validateLhcf`.
  - [ ] Double installation leaves one copy of each course.
  - [ ] Status reflects a half-installed catalog accurately.
- **Baseline:** [x] Implemented: `packages/db/tests/starter.test.ts` shipped.
- **Dependencies:** DISC-391, DISC-374.
- **Notes:** The starter pack is a user's first impression of the curriculum system; it must survive the same validation users' own files face.

### DISC-471 Channel composition test contract

- **What it does:** tests/share-channel-composition.test.ts runs the full channel stack, DbChannelSyncStore plus SyncCoordinator plus importChannelDeck, on one in-memory database with an in-process transport.
- **Repo placement:** `packages/db/tests/share-channel-composition.test.ts` (324 lines).
- **Rules:**
  - Composition tests cover what the database and the deck import do with engine outputs; conflict, publisher-removal, and failure paths are covered by the pure engine tests in packages/core, and this suite does not duplicate them.
  - The transport is `InMemoryChannelTransport`: no HTTP, no network; the composition under test is store plus coordinator plus import, not the wire.
  - Transport failures simulate through core's `TransportError`, so failure recording (DISC-453) is exercised without a server.
  - The suite asserts against real table contents (drizzle over the shipped schema), not against mocks of the store.
  - End-to-end means end-to-end: a published update flows through sync into imported deck rows in one test.
- **Acceptance:**
  - [ ] A channel update synced through the coordinator lands as updated deck cards.
  - [ ] A transport failure records the failure and leaves prior content intact.
  - [ ] No test in this suite opens a socket.
- **Baseline:** [x] Implemented: `packages/db/tests/share-channel-composition.test.ts` shipped.
- **Dependencies:** DISC-434, DISC-437, DISC-453.
- **Notes:** The split of concerns (core tests the engine, this suite tests the composition) keeps both suites fast and precise.

### DISC-472 Test hermeticity rule

- **What it does:** tests/sync.test.ts and review-service.test.ts encode the suite-wide hermeticity rule: tests never open the developer database, and the schema bootstraps in memory through the production pipeline.
- **Repo placement:** `packages/db/tests/{sync,review-service}.test.ts` (shared header convention).
- **Rules:**
  - Never open the developer database (data/learning-hub.db) from tests: parallel vitest workers opening it would corrupt real data; the comment marks this as load-bearing.
  - The canonical schema bootstraps in memory through the production `initDb` pipeline (or the DDL-plus-migrations path), so tests run against the real schema.
  - Cross-device tests create one in-memory database per simulated device and exchange only through production paths (backupAll/mergeBackup/executeCloudSync with a stubbed fetch).
  - Foreign keys are enabled on every test handle, matching production pragmas.
  - Seeded content is neutralized explicitly where a test needs a clean table (the zero-the-decks pattern), never assumed absent.
- **Acceptance:**
  - [ ] A grep of the suite finds no reference to the developer database path in an open call.
  - [ ] Tests pass under parallel workers with no shared state.
  - [ ] Every test handle has foreign_keys on.
- **Baseline:** [x] Implemented: enforced across `packages/db/tests/` as shipped.
- **Dependencies:** DISC-374, DISC-451.
- **Notes:** Hermeticity is a suite-level invariant; one non-hermetic test can corrupt the developer's real library.

### DISC-473 Review service error contract

- **What it does:** tests/review-service.test.ts (475 lines) pins the review service's behavior, including its typed error surface: `CardNotFoundError` and `ValidationError`.
- **Repo placement:** `packages/db/tests/review-service.test.ts`.
- **Rules:**
  - `executeReview` and `executeBatchReview` are the only review entry points (the one-grading-path doctrine, DISC-462).
  - Reviewing a missing card throws `CardNotFoundError`; invalid input throws `ValidationError`; both are typed, catchable, and mapped by the API envelope (PLAT-984), never bare Error instances.
  - Batch review is transactional: one bad card fails the batch with no partial grading.
  - The service updates scheduling through core's FSRS computation; the test pins outcomes against known review histories.
  - Review writes and their XP effects land together (DISC-468), never as separate transactions that can split.
- **Acceptance:**
  - [ ] A review of a deleted card id throws `CardNotFoundError`.
  - [ ] A malformed rating throws `ValidationError` with no rows written.
  - [ ] A batch with one invalid card commits nothing.
- **Baseline:** [x] Implemented: `packages/db/tests/review-service.test.ts` shipped.
- **Dependencies:** DISC-360, DISC-462, PLAT-984.
- **Notes:** Typed errors are the contract between the db layer and the API envelope; generic errors would collapse every failure into a 500.
