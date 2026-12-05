# Web test-encoded contracts: platform bridges, hub registry, deck doctor, import and export

Grounded in `apps/web/tests/{device-owner,device,hub-registry,decks-doctor,import-export-api}.test.ts` (read this session).

### PLAT-1048 Device owner provisioning bridge contract

- **What it does:** tests/device-owner.test.ts (31 lines) pins the web half of the Android Device Owner provisioning bridge (M2-10): off-Android the helpers are no-ops, and the ADB command string matches exactly what the Kotlin receiver accepts.
- **Repo placement:** `apps/web/tests/device-owner.test.ts` over `src/platform/device-owner.ts`.
- **Rules:**
  - `DEVICE_OWNER_ADB_COMMAND` is pinned verbatim: the manifest registration and the setup wizard must never drift from the command the receiver declares.
  - `deviceOwnerProvisioningSupported` and `deviceOwnerStatus` are safe no-ops off Android; calling them on web or desktop returns an unsupported answer, never a throw.
  - The bridge is one-directional truth: the Kotlin receiver declares what it accepts and the web constant mirrors it; the test fails if either side changes alone.
- **Acceptance:**
  - [ ] The ADB command string matches the Kotlin declaration.
  - [ ] Status calls off Android resolve to unsupported without throwing.
- **Baseline:** [x] Implemented: `apps/web/tests/device-owner.test.ts` shipped.
- **Dependencies:** PLAT-916 (Android platform surfaces).
- **Notes:** Cross-language constants are drift magnets; pinning the string in both test suites is the only cheap guard.

### PLAT-1049 Platform detection contract

- **What it does:** tests/device.test.ts (141 lines) pins `detectPlatform` in device.ts: SSR, regular browsers, and both Tauri shells each resolve to their correct platform label.
- **Repo placement:** `apps/web/tests/device.test.ts` over `src/platform/device.ts`.
- **Rules:**
  - SSR resolves to 'other'; no window access happens during server render.
  - Regular browsers resolve 'web' on desktop and 'android' on mobile.
  - The Tauri shell on Windows resolves 'windows' (WebView2 without a tauri marker in the userAgent), and the Tauri shell on Android resolves 'android'.
  - Detection is a pure function of the environment signals; the suite mocks transports and user agents to cover each case.
  - Every platform-gated feature reads this detection; a misclassification here cascades everywhere.
- **Acceptance:**
  - [ ] Each of the five environment cases resolves its documented label.
  - [ ] No case throws under SSR.
- **Baseline:** [x] Implemented: `apps/web/tests/device.test.ts` shipped.
- **Dependencies:** PLAT-1048, PLAT-987.
- **Notes:** Platform detection is load-bearing for every capability branch in the app; it gets its own suite for that reason.

### PLAT-1050 Hub registry parity guard

- **What it does:** tests/hub-registry.test.ts (81 lines) guards the one-codebase-two-runtimes contract: every method exported by an app/api route shim must also be registered in the hub worker's static registry.
- **Repo placement:** `apps/web/tests/hub-registry.test.ts` over `app/api/**` and `src/hub/handlers-registry.ts`.
- **Rules:**
  - Next.js serves `app/api/**` in the browser; under Tauri the hub worker serves the same surface in-webview from `HUB_METHODS`/`registeredRoutes`.
  - The test walks the API directory and asserts every route's exported methods appear in the registry; a new API route without registry coverage fails here, not on a user's phone.
  - `matchRoute` must resolve each registered route pattern; a pattern that compiles but never matches is a failure.
  - The registry is static (no dynamic import at runtime), so this structural check is exhaustive.
- **Acceptance:**
  - [ ] Every app/api route method has a registry entry.
  - [ ] Every registry pattern matches its route.
  - [ ] A new route without registration fails the suite.
- **Baseline:** [x] Implemented: `apps/web/tests/hub-registry.test.ts` shipped.
- **Dependencies:** PLAT-994, PLAT-1042.
- **Notes:** Same philosophy as the headless composition guard: structural parity checked statically so runtime drift is impossible to miss.

### PLAT-1051 Deck doctor contract

- **What it does:** tests/decks-doctor.test.ts (256 lines) pins the Deck Doctor handler (F-12): GET diagnosis over seeded decks and POST applying mechanical fixes transactionally.
- **Repo placement:** `apps/web/tests/decks-doctor.test.ts` over the deck-doctor route.
- **Rules:**
  - GET returns the diagnosis over the real seeded decks; findings come from the database, not canned data.
  - POST applies mechanical actions: suspend, delete with tombstone, cloze regeneration, and deck rename; each action is transactional.
  - A failure mid-apply rolls the whole action back; partial fixes never persist.
  - Deletes write tombstones so the fix propagates through sync (DISC-461 doctrine).
  - Input is strictly validated with zod; unknown actions and bad targets are 400s.
- **Acceptance:**
  - [ ] A failing action leaves the database exactly as before.
  - [ ] A deleted card carries a tombstone.
  - [ ] An unknown action is a 400.
- **Baseline:** [x] Implemented: `apps/web/tests/decks-doctor.test.ts` shipped.
- **Dependencies:** DISC-461, PLAT-983.
- **Notes:** Transactional repair is the difference between a doctor and a hazard; rollback is pinned, not assumed.

### PLAT-1052 Import and export API contract

- **What it does:** tests/import-export-api.test.ts (131 lines) pins deck import (POST /api/import, txt and json) and export (GET /api/export, txt and json attachments).
- **Repo placement:** `apps/web/tests/import-export-api.test.ts` over the import/export routes and `exportDeckToJSON` from `@learning-hub/core`.
- **Rules:**
  - Import accepts the txt and json formats; the parsed cards land in the target deck with correct fields.
  - Export returns both formats as downloadable attachments with the right content disposition.
  - The json export shape comes from the shared core exporter, so every host exports identically.
  - Round trip: import of an exported file reproduces the deck.
  - Import validation failures are 400 envelopes; nothing partial is written.
- **Acceptance:**
  - [ ] A txt export re-imports to the same cards.
  - [ ] A json export re-imports to the same cards.
  - [ ] A malformed import file is a 400 with no rows written.
- **Baseline:** [x] Implemented: `apps/web/tests/import-export-api.test.ts` shipped.
- **Dependencies:** PLAT-983; core exporter shared with CLI (PLAT-994 doctrine).
- **Notes:** Import/export is the user's exit ramp; round-trip fidelity is a trust property, not a nice-to-have.
