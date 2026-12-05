# Web test-encoded contracts: feature domains, backup API, calendar import, import summary, exercise shuffle

Grounded in `apps/web/tests/{feature-domains-api,backup-api,calendar-import,import-summary,exercise-shuffle,channel-subscriptions-storage}.test.ts` (read this session).

### PLAT-1053 Feature domains API contract

- **What it does:** tests/feature-domains-api.test.ts (415 lines) pins end-to-end Request-to-Response handling across the feature domain routes (F-16).
- **Repo placement:** `apps/web/tests/feature-domains-api.test.ts` over the feature routes.
- **Rules:**
  - Covered domains: calendar (ics format), canvas CRUD, distractions, friction honesty log, memory palace, physio tracking, world economy (state, market, avatar, plots), timeline, commitments, quotes, starter packs, weekly review, and dashboard.
  - Each domain is exercised as real Request to Response against a temp database; handlers are not called with pre-digested inputs.
  - Responses carry the shared envelope (PLAT-984) and the domain payload in its documented shape.
  - The suite is the broad integration net: domain-specific suites pin depth, this one pins reach.
- **Acceptance:**
  - [ ] Every listed domain answers its happy-path request with the documented shape.
  - [ ] No domain route 500s on its standard request.
- **Baseline:** [x] Implemented: `apps/web/tests/feature-domains-api.test.ts` shipped.
- **Dependencies:** PLAT-984, PLAT-1045.
- **Notes:** Breadth suites rot when domains are added without joining them; the F-16 series is enumerated so additions are explicit.

### PLAT-1054 Backup API contract

- **What it does:** tests/backup-api.test.ts (160 lines) pins the backup routes (F-16): whole-database download, destructive restore, Smart Merge restore, and round-trip fidelity.
- **Repo placement:** `apps/web/tests/backup-api.test.ts` over the backup routes.
- **Rules:**
  - GET downloads the whole database as a backup file.
  - POST with mode=replace is the destructive restore: current data is replaced by the uploaded backup.
  - POST with mode=merge is non-destructive Smart Merge (DISC-449): uploaded rows merge into current data under the merge rules.
  - Round-trip fidelity: a backup restored into a fresh database yields the same data.
  - The body limit (PLAT-1032) applies to both restore modes.
- **Acceptance:**
  - [ ] A replace restore yields exactly the backup's contents.
  - [ ] A merge restore preserves current rows not present in the backup.
  - [ ] A download then restore round trip is lossless.
- **Baseline:** [x] Implemented: `apps/web/tests/backup-api.test.ts` shipped.
- **Dependencies:** PLAT-1032, DISC-449, DISC-451.
- **Notes:** Destructive and merge modes are both first-class; the mode is a query parameter the handler validates strictly.

### PLAT-1055 Calendar import contract

- **What it does:** tests/calendar-import.test.ts (256 lines) pins the calendar import feature (S3-27): the import handler, the device-local subscription store, and the SSR-safe subscriptions section.
- **Repo placement:** `apps/web/tests/calendar-import.test.ts` over `POST /api/calendar/import` and `src/lib/calendar-feeds.ts`.
- **Rules:**
  - The handler validates the body: https-only feed URLs and the kind enum; anything else is a 400.
  - The handler is the one network hop and goes through the bounded-fetch seam (PLAT-1030); an unreachable feed answers an honest 502, and a junk feed parses to an empty collection (parser totality).
  - The subscription store is device-local: defaults, add/remove/update round trips, per-subscription feed cache, and corrupted storage degrading to empty rather than crashing.
  - `CalendarSubscriptions` renders SSR-safe via effect-only storage reads, and the section is mounted on /planner (S3-42 sweep check).
- **Acceptance:**
  - [ ] An http (not https) feed URL is a 400.
  - [ ] An unreachable feed is a 502; a junk feed is an empty collection.
  - [ ] Corrupted stored subscriptions degrade to the empty list.
- **Baseline:** [x] Implemented: `apps/web/tests/calendar-import.test.ts` shipped.
- **Dependencies:** PLAT-1030, DISC-457, PLAT-987 (SSR discipline).
- **Notes:** Parser totality means the worst a junk feed can do is say nothing; it can never crash the planner.

### PLAT-1056 Import summary and status line contract

- **What it does:** tests/import-summary.test.ts (64 lines) pins `summarizeImport` and the `StatusLineView` it feeds: import results render as an honest headline plus warnings.
- **Repo placement:** `apps/web/tests/import-summary.test.ts` over `src/lib/import-summary.ts` and `src/components/StatusLineView.tsx`.
- **Rules:**
  - A clean import has no warning: { imported: 12 } yields the headline "Imported 12 cards" and a null warning.
  - Partial or problematic imports yield the headline plus a warning naming what was skipped or failed; counts are never silently dropped.
  - `StatusLineView` renders the summary via SSR static markup, so the result is visible without client hydration.
  - The summary is derived from the import result; the renderer never invents counts.
- **Acceptance:**
  - [ ] A clean import shows headline and no warning.
  - [ ] A partial import shows both headline and warning.
  - [ ] The status line renders server-side.
- **Baseline:** [x] Implemented: `apps/web/tests/import-summary.test.ts` shipped.
- **Dependencies:** PLAT-1052.
- **Notes:** Honest import reporting is part of the exit-ramp trust property: the user sees exactly what landed.

### PLAT-1057 Exercise shuffle determinism contract

- **What it does:** tests/exercise-shuffle.test.ts (27 lines) property-tests the exercise shuffler: a deterministic permutation per seed.
- **Repo placement:** `apps/web/tests/exercise-shuffle.test.ts` over `src/ui/exercises/shuffle.ts`.
- **Rules:**
  - `shuffledIndices(n, seed)` is a pure function: the same n and seed always yield the same order, verified property-based with fast-check over sizes 0 to 30 and arbitrary seeds.
  - The output is a true permutation: sorted, it equals 0..n-1; no index is dropped, duplicated, or invented.
  - `seedFrom` derives seeds deterministically so a session can replay its exact order (resume, review-after-interrupt).
  - Edge sizes (0, 1) are covered by the property bounds.
- **Acceptance:**
  - [ ] Same seed gives same order for every tested size.
  - [ ] Output is always a permutation of the indices.
  - [ ] Different seeds give different orders for nontrivial sizes.
- **Baseline:** [x] Implemented: `apps/web/tests/exercise-shuffle.test.ts` shipped.
- **Dependencies:** none beyond the ui module.
- **Notes:** Deterministic shuffling is what makes an interrupted exercise session resumable in place; randomness without a seed would reshuffle on every render.

### PLAT-1058 Channel subscriptions storage contract

- **What it does:** tests/channel-subscriptions-storage.test.ts (29 lines) pins `parseStoredSubscriptions`: stored channel subscriptions parse strictly, and anything else degrades to empty.
- **Repo placement:** `apps/web/tests/channel-subscriptions-storage.test.ts` over `src/lib/channel-subscriptions-storage.ts`.
- **Rules:**
  - Valid records parse through exactly, preserving manifest id, localItems, and localVersion.
  - Missing, corrupt, or non-array stored values (null, empty string, broken JSON, an object) all parse to the empty list; no throw, no partial record.
  - The parser is the single read path for the stored value, so leniency lives in exactly one place.
  - A version field rides each record so future migrations can discriminate (PLAT storage-versioning doctrine).
- **Acceptance:**
  - [ ] A valid stored array round-trips.
  - [ ] Each corrupt case yields the empty list.
  - [ ] No input throws.
- **Baseline:** [x] Implemented: `apps/web/tests/channel-subscriptions-storage.test.ts` shipped.
- **Dependencies:** DISC-457 (share channel subscriptions).
- **Cross-references:** Test-side pair of PLAT-1710 (canonical implementation entry).
- **Notes:** Local-storage parsers are where corrupt-state crashes come from; degrade-to-empty is the house rule and it is pinned here.
