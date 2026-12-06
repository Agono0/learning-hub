# Web test contracts: notifications API, notes-project linking, net bridge, nav model, orphan wiring, page-API contract

Grounded in `apps/web/tests/{notifications-api,notes-project-linking,net-bridge,nav,orphaned-endpoints-wiring,page-api-contract}.test.ts` (read this session).

### PLAT-1188 Notifications API suite contract

- **What it does:** tests/notifications-api.test.ts (208 lines) pins /api/notifications/prefs and /api/notifications/log against an isolated temp database: policy round-trips through the pure parser, the ledger is append-only, and the daily-cap counter respects the caller's timezone offset.
- **Repo placement:** `apps/web/tests/notifications-api.test.ts` over `src/server/handlers/notifications/{prefs,log}/route`.
- **Rules:**
  - Preference PUT/GET round-trips through the pure parser: what validates is what persists.
  - The notification log is append-only: entries accumulate, never rewrite.
  - The daily cap counts per the caller's tz offset, so a notification sent at 23:30 UTC counts against the user's local day.
  - All state lives in the isolated temp database (LEARNING_HUB_DB before import).
- **Acceptance:**
  - [ ] The cap boundary respects the supplied timezone offset.
  - [ ] Repeated reads never mutate the ledger.
- **Baseline:** [x] Implemented: `apps/web/tests/notifications-api.test.ts` shipped.
- **Dependencies:** PLAT-983, DISC-454.
- **Notes:** Timezone-aware caps are the difference between a daily limit and a UTC-day limit; the suite pins the user's day as the truth.

### PLAT-1189 Notes project linking suite contract

- **What it does:** tests/notes-project-linking.test.ts (102 lines) pins notes-to-project linking (S3-93): a note's fields.projectId links it to a task project, GET ?projectId filters to those notes, and PATCH maintains the link with null clearing every field.
- **Repo placement:** `apps/web/tests/notes-project-linking.test.ts` over the notes handlers against an isolated temp database (the settings-haptics pattern: real Requests against real handlers).
- **Rules:**
  - Setting fields.projectId links the note; GET with ?projectId returns exactly the linked notes.
  - PATCH updates the link; a null fields value clears every field.
  - Handlers are driven with real Request objects, no mocks.
- **Acceptance:**
  - [ ] Filtering returns only linked notes.
  - [ ] Null fields clear the link completely.
- **Baseline:** [x] Implemented: `apps/web/tests/notes-project-linking.test.ts` shipped.
- **Dependencies:** PLAT-1151, PLAT-983.
- **Notes:** The link lives in note fields, not a join table; clearing is total, so no stale half-links survive.

### PLAT-1190 Net bridge suite contract

- **What it does:** tests/net-bridge.test.ts (133 lines) pins the worker-to-main outbound network bridge (AI provider traffic under Tauri): a bridged fetch must behave like fetch, with streamed bodies, HTTP errors as responses, transport errors as rejections, and AbortSignal honored.
- **Repo placement:** `apps/web/tests/net-bridge.test.ts` over `src/hub/net-bridge` (`createBridgedFetch`, `NetBridge`), `src/hub/protocol` (`HubNetFromWorker`, `HubNetToWorker`), and `src/server/net` (`remoteFetch`, `setRemoteFetch`).
- **Rules:**
  - The harness wires the bridge to a fake main thread answering with a script, with replies delivered via queueMicrotask.
  - Response bodies stream across the bridge; HTTP errors arrive as responses, not rejections.
  - Transport failures reject the promise; AbortSignal cancels in-flight requests.
  - `remoteFetch` and `setRemoteFetch` pin the server-side seam.
- **Acceptance:**
  - [ ] Error semantics split exactly: HTTP errors resolve, transport errors reject.
  - [ ] Abort during a streamed body stops delivery.
- **Baseline:** [x] Implemented: `apps/web/tests/net-bridge.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-454.
- **Notes:** Fetch-semantics parity is the whole contract: worker code must not need to know it is bridged.

### PLAT-1191 Nav model suite contract

- **What it does:** tests/nav.test.ts (97 lines) pins the navigation model and theme helpers: the five canonical scaffolder groups, self-consistency invariants, active-route matching, and theme normalization.
- **Repo placement:** `apps/web/tests/nav.test.ts` over `src/components/nav` (`ALL_NAV_ITEMS`, `DEFAULT_COLLAPSED_GROUPS`, `NAV`, `PRIMARY_NAV_ITEMS`, `isActive`) and `src/components/ThemeSync` (`normalizeThemePreference`).
- **Rules:**
  - The group order is pinned: Learn, Practice studios, Explore, Discipline, Create and Analyze; the science studios live in their own collapsed group so Learn stays scannable (the IA split recorded in the repo's ux-audit doc).
  - Invariants are self-consistency checks, not magic counts: every route appears exactly once across groups, and PRIMARY_NAV_ITEMS and DEFAULT_COLLAPSED_GROUPS agree with NAV.
  - `isActive` pins route matching; `normalizeThemePreference` pins theme normalization.
- **Acceptance:**
  - [ ] Every nav item lands in exactly one group.
  - [ ] The group order matches the pinned list.
- **Baseline:** [x] Implemented: `apps/web/tests/nav.test.ts` shipped.
- **Dependencies:** PLAT-987.
- **Notes:** Self-consistency over magic counts is the maintainable pin: adding a page fails the invariant checks, not a hardcoded total.

### PLAT-1192 Orphaned endpoints wiring suite contract

- **What it does:** tests/orphaned-endpoints-wiring.test.ts (194 lines) pins the wiring contract for six previously orphaned endpoints, each now called from a real page component, mirroring exactly what the components send against an isolated temp database.
- **Repo placement:** `apps/web/tests/orphaned-endpoints-wiring.test.ts` over `src/server/handlers/{cognitive/flow-state,cognitive/dual-coding,hud/quick-review,onboarding/detox,...}/route`.
- **Rules:**
  - The wirings pin: DualCodingAnalyzer on /canvas, QuickReviewWidget on the dashboard, DetoxWizard on /settings, AudioDigestCard on /audio-commute, RemedialPanel on /curriculum. FlowStatePanel is not one of them: it is unmounted (#2258), and the suite only pins its endpoint.
  - Tests mirror exactly what the components send: same method, same body shapes, against the real handlers.
  - All handlers run against the isolated temp database.
- **Acceptance:**
  - [ ] Each endpoint answers the exact payload its component sends.
- **Baseline:** [x] Implemented: `apps/web/tests/orphaned-endpoints-wiring.test.ts` shipped.
- **Dependencies:** PLAT-983, PLAT-1185.
- **Notes:** An endpoint with no caller is a liability; this suite keeps the six wired endpoints honest by replaying their real callers' traffic.

### PLAT-1193 Page API contract suite contract

- **What it does:** tests/page-api-contract.test.ts (206 lines) pins the page-to-API contract for /api/ai/transport, the endpoint TransportPanel calls on mount, with real handlers against a temp SQLite file seeded with synthetic data only.
- **Repo placement:** `apps/web/tests/page-api-contract.test.ts` over `src/server/handlers/ai/transport/route` and `@learning-hub/db`.
- **Rules:**
  - The handler answers the exact read the TransportPanel issues on mount.
  - Seed data is synthetic only, in an isolated temp database.
  - The contract covers the response shape the panel renders against (session-backed fixture).
- **Acceptance:**
  - [ ] The mount-time read returns the pinned shape.
- **Baseline:** [x] Implemented: `apps/web/tests/page-api-contract.test.ts` shipped.
- **Dependencies:** PLAT-1192, PLAT-983.
- **Notes:** Mount-time reads are the highest-stakes contract: they run on every page visit, so a shape drift breaks the page for everyone at once.
