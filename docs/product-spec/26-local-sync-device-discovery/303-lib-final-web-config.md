# Local Sync Spec Entries - Lib Final and Web Config

Local-sync and device-discovery entries for the local-sync lane. Batch 173, file 3 of 3: the last lib providers, the instrumentation hook, the proxy, and the test runner configs. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1361 Global timer provider contract

What it does: Global focus timer provider - one timer for the whole app. Mounted once in Providers; owns the engine state, persists it to localStorage (a reload or app restart resumes the exact same session - wall-clock endsAt makes that drift-free), reconciles on visibilitychange, and turns derived completion events into a canonical focus-session PATCH (XP flows through the one grading path) and a user-managed notification via the Notification Center gate.

Repo placement: `apps/web/src/lib/use-global-timer.tsx` ('use client').

Rules:

- One app-wide timer; mounted once in Providers.
- Wall-clock endsAt persistence: reload-resume is drift-free.
- Completion becomes exactly one focus-session PATCH plus one gated notification.

Acceptance:

- [x] Single persistent timer with drift-free resume
- [x] Canonical completion PATCH through the one grading path

Baseline: Implemented. Global timer provider shipped.

Dependencies: PLAT-1780 Providers contract (the mount point); focus session routes.

Notes: Wall-clock persistence, not elapsed-time: a laptop lid close cannot steal focus minutes.

### DISC-1362 Max Focus notifier contract

What it does: Max Focus session notifications (the file cites M2-31, recorded descriptively) - one app-wide watcher mounted in Providers that routes the lock's engage/unlock transitions through the Notification Center gate (channel max_focus). Engaged: a persistent "session running" toast - on web hosts delivered with requireInteraction plus a shared tag so it stays on screen and replaces itself instead of stacking; native hosts send their plain equivalent. Unlocked: a replacement toast (same tag) announcing the unlock.

Repo placement: `apps/web/src/lib/use-max-focus-notifier.tsx` ('use client').

Rules:

- One watcher, mounted in Providers, channel max_focus through the gate.
- Shared tag replacement: notifications update in place, never stack.

Acceptance:

- [x] Gated engage/unlock notifications with tag replacement

Baseline: Implemented. Max Focus notifier shipped.

Dependencies: PLAT-1780 Providers; PLAT-1802 lock task bridge (the transition source).

Notes: Tag-replacement is the discipline: a focus session produces one living notification, not a pile.

### DISC-1363 Instrumentation hook contract

What it does: Next.js instrumentation hook. On the Node server runtime only, registers the connect-time pinned fetch for bounded URL fetches (calendar import, article ingest). The dynamic import keeps node: modules out of the edge, browser and Tauri static-export bundles. Lives in src/ because the app uses a src directory (Next ignores a root-level file then). bounded-fetch ALSO fails closed on any Node runtime with no pinned fetch registered, so a missing or failed registration cannot silently fall back to the global fetch.

Repo placement: `apps/web/src/instrumentation.ts`.

Rules:

- register() no-ops unless NEXT_RUNTIME is nodejs.
- Pinned fetch registered via dynamic import only.
- Fail-closed: no registration means refusal, never fallback.

Acceptance:

- [x] Runtime-gated pinned-fetch registration
- [x] Fail-closed behavior recorded

Baseline: Implemented. Instrumentation hook shipped.

Dependencies: DISC-1291 Pinned Node fetch contract; bounded-fetch entries.

Cross-references: Duplicate of DISC-940 (canonical) for the same subject.

Notes: The fail-closed pairing is the security story: registration wires the guard, and its absence is still safe.

### DISC-1364 Proxy host guard contract

What it does: Next 16 proxy (formerly middleware): refuses requests whose Host or Origin this server does not serve. Logic and limits live in src/lib/host-guard.ts. Only runs for the Node web target; the Tauri static export has no server (pageExtensions ['tsx'] also drops this file there).

Repo placement: `apps/web/proxy.ts`.

Rules:

- Host/Origin refusal per host-guard's verdict.
- Node web target only; absent from the static export by construction.

Acceptance:

- [x] Host/Origin guarding at the edge of the Node server

Baseline: Implemented. Proxy host guard shipped.

Dependencies: host-guard lib (checkRequest, readGuardConfig); host guard tests DISC-1349.

Notes: The export dropping this file is intentional: there is no server to guard in Tauri.

### DISC-1365 Test runner configs contract

What it does: The two test-runner configs. playwright.config.ts: browser-level smoke suite complementing the API/CLI/MCP e2e tiers - drives real Chromium against next dev booted on an isolated DB clone (tests/ui/setup/with-test-server.mjs); npm run test:ui, shardable 1/3 with UI_SMOKE_PORT 3100/3101/3102 per shard, each shard booting its own server and DB clone so shards never share state. vitest.config.ts: mirrors apps/web/tsconfig.json paths so route modules resolve in vitest; regex aliases first so any @learning-hub/core/<domain> subpath works without listing it.

Repo placement: `apps/web/playwright.config.ts`, `apps/web/vitest.config.ts`.

Rules:

- UI shards never share state: own server, own port, own DB clone.
- Vitest aliases mirror tsconfig paths, regex-first for core subpaths.

Acceptance:

- [x] Isolated-shard Playwright config
- [x] tsconfig-mirroring Vitest aliases

Baseline: Implemented. Test runner configs shipped.

Dependencies: DISC-1336 SP integration tests (the isolation discipline these configs encode).

Notes: Shard isolation is what makes the smoke suite parallel-safe.

---

_Batch 173, file 3 of 3. Entries DISC-1361 through DISC-1365. Sources: apps/web/src/lib heads (use-global-timer.tsx, use-max-focus-notifier.tsx), apps/web/src/instrumentation.ts, apps/web/proxy.ts, playwright.config.ts and vitest.config.ts heads, 2026-11-29._
