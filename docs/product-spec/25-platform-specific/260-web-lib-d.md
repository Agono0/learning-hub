# Platform Spec Entries - Web Lib D

**Status:** reachable - `apps/web/src/lib/channel-subscriptions-storage.ts` exists and the import graph reaches it; `apps/web/tests/channel-subscriptions-storage.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 152, file 2 of 3: apps/web/src/lib modules (channel-subscriptions-storage, cue-sequencer, curriculum-api, curriculum-server, db). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1710 Channel subscriptions storage contract

What it does: Tolerant read of the stored channel subscriptions. Both the share panel and the update banner used to cast the stored JSON straight to an array; a value that parsed fine but had the wrong shape (an object, a null entry, a record with no localItems) crashed the page on `.map`/`.find` every time it loaded, with no way to recover short of clearing site data. The `StoredSubscriptionShape` interface (manifest record plus localItems array) is the tolerance boundary.

Repo placement: `apps/web/src/lib/channel-subscriptions-storage.ts` (45 lines).

Rules:

- Stored JSON is validated against `StoredSubscriptionShape` before use, never cast blind.
- Wrong-shaped values must not crash the page.
- Crash history recorded descriptively in the header.

Acceptance:

- [x] Tolerant shape validation over stored subscription JSON
- [x] Share panel and update banner consume the tolerant read

Baseline: Implemented. Tolerant subscription storage shipped in apps/web.

Dependencies: share-channels repo PLAT-1694 (server side); share panel and update banner surfaces.

Cross-references: PLAT-1058 pins the test file.

Notes: Tolerant reads of device-local JSON are the recovery path when a stored shape predates the current code.

### PLAT-1711 Cue sequencer contract

What it does: Plays a list of spoken cues one after another with a pause between them. `stop()` (or a new `start()`) cancels everything pending, including the next cue that is waiting out its pause; without that, pressing Stop during a pause let the following cue start speaking anyway (the recorded bug this module fixes). Cues are `CueLike` (text plus pauseMs).

Repo placement: `apps/web/src/lib/cue-sequencer.ts` (60 lines).

Rules:

- Cues play sequentially with `pauseMs` between them.
- `stop()` and re-`start()` cancel ALL pending work, including a cue mid-pause.
- `CueLike` shape is text plus pauseMs.

Acceptance:

- [x] Sequential cue playback with pauses
- [x] Stop/restart cancels pending cues including mid-pause ones

Baseline: Implemented. Cue sequencer shipped in apps/web.

Dependencies: audio-engine PLAT-1706 for speech output.

Notes: The mid-pause cancellation is the exact recorded defect; the module exists to make Stop authoritative.

### PLAT-1712 Curriculum API client contract

What it does: Typed client for the curriculum API - one place for paths, response types and TanStack Query keys, so pages never re-declare interfaces. Response types come from the repositories as type-only imports: erased at build time, so nothing server-side reaches the client bundle.

Repo placement: `apps/web/src/lib/curriculum-api.ts` (130 lines).

Rules:

- Single source for curriculum API paths, response types and query keys.
- Pages never re-declare these interfaces.
- Repository types imported type-only (erased at build time, no server code in the client bundle).

Acceptance:

- [x] Centralized paths, response types and query keys
- [x] Type-only imports from repositories
- [x] No server-side code in the client bundle

Baseline: Implemented. Curriculum API client shipped in apps/web.

Dependencies: learning repo PLAT-1685 (type source); TanStack Query.

Notes: Type-only imports are how the client shares server types without bundling the server.

### PLAT-1713 Curriculum server contract

What it does: Server-side curriculum persistence - shared by /api/ai/generate (kind: 'course') and /api/curriculum (POST generate). Transactional writes via `withTransaction` over the courses and lessons tables.

Repo placement: `apps/web/src/lib/curriculum-server.ts` (131 lines).

Rules:

- Shared persistence for both course-generation routes.
- Writes transactional via `withTransaction` over courses and lessons.

Acceptance:

- [x] One persistence implementation shared by both generation routes
- [x] Transactional course/lesson writes

Baseline: Implemented. Curriculum server persistence shipped in apps/web.

Dependencies: curriculum repo DISC-1158; ai-generate route PLAT-1207.

Notes: Two generation entry points, one write path: generated courses look identical regardless of which route made them.

### PLAT-1714 Web DB accessor contract

What it does: Server-only DB accessor for the Next.js app. DO NOT import from client components - better-sqlite3 is a native module. Re-exports `db` from @learning-hub/db.

Repo placement: `apps/web/src/lib/db.ts` (7 lines).

Rules:

- Server-only import; client components must never import it.
- Single re-export of the packages/db `db` handle.

Acceptance:

- [x] Server-only accessor documented and enforced by placement
- [x] Single re-export of the shared handle

Baseline: Implemented. Web DB accessor shipped.

Dependencies: packages/db driver (PLAT-1614 family, sqlite-wasm/better-sqlite3).

Notes: The 7-line module exists so the server-only warning lives at one import site instead of at every route.

---

_Batch 152, file 2 of 3. Entries PLAT-1710 through PLAT-1714. Sources: apps/web/src/lib heads (channel-subscriptions-storage.ts, cue-sequencer.ts, curriculum-api.ts, curriculum-server.ts, db.ts), 2026-11-29._
