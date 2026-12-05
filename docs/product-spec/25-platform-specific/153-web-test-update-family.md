# Web test contracts: self-update banner, channel flag, controller, notes API, progress, scheduler

Grounded in `apps/web/tests/{update-banner,update-channel-flag,update-controller,update-notes-api,update-progress,update-scheduler}.test.ts` (read this session).

### PLAT-1178 Update banner suite contract

- **What it does:** tests/update-banner.test.ts (101 lines) pins the ask-first update banner (O1-15): hot-patch versus full size display, native-required state, ask-first copy, honest dismissal, null-offer and Play-flavor gating, and untrusted-notes escaping.
- **Repo placement:** `apps/web/tests/update-banner.test.ts` over `src/components/UpdateBanner` (`UpdateBanner`, `formatUpdateSize`, `UpdateOffer`).
- **Rules:**
  - The banner is pure presentation over props: no effects, no fetch, SSR-safe via renderToString.
  - Hot-patch size and full size display distinctly (50 KB patch versus 40 MB full in the fixture).
  - Ask-first copy and honest dismissal pin their strings; a null offer renders nothing.
  - Play-flavor gating uses fresh module imports with the baked env (same pattern as the channel flag suite).
  - Update notes are untrusted content: markup in notes renders escaped, never as HTML.
- **Acceptance:**
  - [ ] Null offer renders empty; Play flavor gates the banner.
  - [ ] Hostile note markup stays inert.
- **Baseline:** [x] Implemented: `apps/web/tests/update-banner.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-454.
- **Notes:** Release notes come from a release pipeline the client does not control; escaping is the XSS boundary.

### PLAT-1179 Update channel flag suite contract

- **What it does:** tests/update-channel-flag.test.ts (93 lines) pins the build-time update-flavor flag (O1-12): the pure resolver and the module-level baked constants, both ways.
- **Repo placement:** `apps/web/tests/update-channel-flag.test.ts` over `src/lib/updates` (`resolveUpdateState`, `UPDATE_BUILD_FLAVOR`, `SELF_UPDATE_ENABLED`).
- **Rules:**
  - LH_UPDATE_CHANNEL=play resolves to the store flavor with self-update off (Play policy); matching is exact, case-insensitive, and trimmed.
  - Any release channel, unset, or unknown value resolves to self-update on (the sideload default).
  - Module-level cases stub process.env.LH_UPDATE_CHANNEL and re-import the module fresh, the same code path the Next build inlines at bundle time.
- **Acceptance:**
  - [ ] play disables self-update on every casing and padding variant.
  - [ ] Unknown channels fail open to the sideload default.
- **Baseline:** [x] Implemented: `apps/web/tests/update-channel-flag.test.ts` shipped.
- **Dependencies:** PLAT-1178.
- **Notes:** Fail-open to sideload is deliberate: only the exact play token opts out, so a typo never silently disables updates for store users.

### PLAT-1180 Update controller suite contract

- **What it does:** tests/update-controller.test.ts (58 lines) pins UpdateController, the app-shell update wiring: hydration-safe, calm by default (renders nothing until a real offer exists), and honoring the Play gate.
- **Repo placement:** `apps/web/tests/update-controller.test.ts` over the UpdateController component with the transport seam mocked (apiGet plus a getter-backed isTauri).
- **Rules:**
  - SSR renders nothing by default; no effects run under renderToString.
  - The transport seam is mocked with a hoisted getter so per-test isTauri reassignment is visible.
  - The effect-driven flow (scheduler to verified manifest to banner to apply) is exercised by the scheduler, banner, sideload, and manifest suites; this suite proves only the shell contract.
- **Acceptance:**
  - [ ] Default render is empty on both transport flavors.
- **Baseline:** [x] Implemented: `apps/web/tests/update-controller.test.ts` shipped.
- **Dependencies:** PLAT-1178, PLAT-1179.
- **Notes:** Calm-by-default is the contract: update UI may never appear speculatively.

### PLAT-1181 Update notes API suite contract

- **What it does:** tests/update-notes-api.test.ts (155 lines) pins the changelog flow (O1-26): the /api/update/notes handler as a pointer proxy with validation, and the fetchChannelNotes wrapper, with GitHub stubbed at global.fetch.
- **Repo placement:** `apps/web/tests/update-notes-api.test.ts` over `src/server/handlers/update/notes/route` and `@learning-hub/core/update` (`parseUpdatePointer`).
- **Rules:**
  - No network in tests: GitHub responses are stubbed at global.fetch.
  - The handler proxies the pointer (channel, version, manifestUrl, publishedAt, notes) after validation; invalid pointers reject.
  - `fetchChannelNotes` wraps the endpoint with the same parsing.
  - The pointer fixture pins its exact shape (nightly channel, dated version string, ISO publishedAt).
- **Acceptance:**
  - [ ] Invalid pointer payloads reject at the boundary.
  - [ ] Stubbed fetch proves no live network dependency.
- **Baseline:** [x] Implemented: `apps/web/tests/update-notes-api.test.ts` shipped.
- **Dependencies:** PLAT-1179, PLAT-983.
- **Notes:** The proxy exists so the client never talks to GitHub directly; validation is applied to the pointer before anything renders.

### PLAT-1182 Update progress suite contract

- **What it does:** tests/update-progress.test.ts (88 lines) pins the download-progress bridge (O1-27): total/defensive ratio math, the off-Tauri no-op hook, and the banner's SSR progress bar.
- **Repo placement:** `apps/web/tests/update-progress.test.ts` over `src/platform/update-progress` (`progressRatio`, `isDownloadComplete`, `notifyUpdateReady`, `useUpdateDownloadProgress`) and `src/components/UpdateBanner`.
- **Rules:**
  - `progressRatio` is defensive about totals (no divide-by-zero, no over-1 ratios).
  - The hook is a no-op off Tauri.
  - The banner renders the progress bar only when a reading is present (SSR-safe).
  - `isDownloadComplete` and `notifyUpdateReady` pin their fixtures.
- **Acceptance:**
  - [ ] Ratio math holds at zero, partial, and over-run totals.
- **Baseline:** [x] Implemented: `apps/web/tests/update-progress.test.ts` shipped.
- **Dependencies:** PLAT-1178.
- **Notes:** Progress UIs fail ugly on zero totals; the defensive pins keep the bar honest before the first byte arrives.

### PLAT-1183 Update scheduler suite contract

- **What it does:** tests/update-scheduler.test.ts (521 lines) pins the update check scheduler (O1-25): the pure check verdict, the metered-connection probe, the check flow, apply-path gates, and the single-instance loop.
- **Repo placement:** `apps/web/tests/update-scheduler.test.ts` over the scheduler module and `@learning-hub/core/update` (`updateSettingsSchema`, `UpdateSettings`).
- **Rules:**
  - `decideUpdateCheck` orders its gates: Play first, then Wi-Fi-only (only a known metered connection defers the cheap pointer check), then the interval, with missing or invalid lastCheckedAt counting as never checked.
  - `isConnectionUnmetered` maps the Network Information API: wifi and ethernet unmetered, cellular or saveData metered, unknown null.
  - `checkForUpdate` fetches the pointer through the transport seam, applies core compareVersions, and persists lastCheckedAt only on success.
  - `requestUpdateDownload` gates the apply path (play, shell, metered) before the update_download_file Tauri command runs.
  - `startUpdateCheckScheduler` runs a single-instance loop honoring the same decision under fake timers with an injected check; a Play build never starts the loop at all.
- **Acceptance:**
  - [ ] Gate ordering holds: Play beats metered beats interval.
  - [ ] lastCheckedAt never persists on a failed check.
- **Baseline:** [x] Implemented: `apps/web/tests/update-scheduler.test.ts` shipped.
- **Dependencies:** PLAT-1182, PLAT-1179, PLAT-1030.
- **Notes:** Persisting the check timestamp only on success means failures retry at the next opportunity instead of silencing checks for a full interval.
