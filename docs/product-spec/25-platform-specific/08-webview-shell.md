# 25. Platform-specific: webview shell, IPC and capability discipline

**Status:** reachable - `packages/core/src/doctor.ts` exists and the import graph reaches it; `packages/core/tests/doctor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The native shell is Tauri: a Rust core plus a webview running the Next.js build (`frontendDist: ../../web/.next-tauri`, dev against `http://localhost:3000`, existing `tauri.conf.json`). These entries cover the shell boundary itself: what the webview may reach, how capabilities are granted, and how each platform's webview differs.

### PLAT-129 Capability minimalism and audit

- **Parent / sub-features:** PLAT-000. Children: PLAT-130 to PLAT-134.
- **What it does:** The shell's capability files grant the smallest permission set, split per platform, and every grant carries a written reason.
- **Rules and edge cases:**
  1. Three files exist (existing): `default.json` (all platforms: core, dialog save, fs write-file, notification, log, http), `desktop.json` (window-state, updater), `mobile.json` (haptics).
  2. The default file documents its own intent: the backend runs in the webview, so the shell only needs save dialogs, writing the picked file, outbound HTTP for the configured AI provider, notifications and logging (existing description).
  3. Every new capability entry requires a one-line reason in the file and a review note in the PR (new rule).
  4. A capability used by no code path is removed at audit (new rule; audit runs per release).
  5. Capabilities are per-window (`windows: ["main"]`, existing); a second window never inherits silently.
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/capabilities/` (existing).
- **Dependencies:** PLAT-130.
- **Acceptance:**
  - [ ] The capability set passes the per-release audit with reasons.
  - [ ] No unused grant survives an audit.
- **Test plan:** Audit script diffing grants versus `invoke` usage.
- **Sources:** `apps/native/src-tauri/capabilities/` (existing code).
- **Baseline:** [x] Files exist with minimal grants; audit tooling is [ ].
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-130 HTTP scope from the webview

- **Parent / sub-features:** PLAT-129.
- **What it does:** The webview may make outbound HTTP only within the granted scope, and the scope today is broad on purpose for the user's own AI provider; tightening it is tracked honestly.
- **Rules and edge cases:**
  1. The grant today allows all `https://**` and `http://**` shapes (existing `default.json`), because the user configures arbitrary AI provider endpoints; this is broader than ideal and marked as a known trade-off.
  2. AI endpoint settings (provider, model, base URL, key, headers) are device-local and never come from sync or backup (existing `backup.ts` overlay, LSYN-011).
  3. Tightening path (new): scope by default to the sync host plus the configured AI base URL, with a per-provider addition flow.
  4. Plain HTTP is allowed today for local dev and LAN work; production builds restrict to https except explicit loopback and paired LAN sessions (new rule matching the `share-channel-sync.ts` transport-options comment).
- **Data:** AI endpoint fields device-local (existing).
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/capabilities/default.json` (existing, tighten `new`).
- **Dependencies:** LSYN-001, LSYN-011.
- **Acceptance:**
  - [ ] Production build refuses plain http outside loopback and paired LAN.
  - [ ] A provider endpoint not in scope fails with a named error.
- **Test plan:** Scope audit test; per-build manifest diff.
- **Sources:** `apps/native/src-tauri/capabilities/default.json`, `packages/db/src/share-channel-sync.ts` (existing code).
- **Baseline:** [~] Broad grant exists; tightening is [ ].
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-131 Content Security Policy state

- **Parent / sub-features:** PLAT-129.
- **What it does:** The shell today sets `csp: null` (existing `tauri.conf.json`), which is a gap; a strict CSP is specified here and lands with the web build.
- **Rules and edge cases:**
  1. Target CSP (new, proposal): default-src 'self'; connect-src 'self' plus the configured sync and AI endpoints; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' only if the styling pipeline requires it, with the reason recorded.
  2. No `unsafe-eval` in any build (hard rule).
  3. The CSP ships as a meta or header consistent across the web server and the Tauri shell; drift between the two is a CI failure (new check).
  4. Dev mode relaxes only what HMR needs, and only in dev builds (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing, change `new`), web headers (`unknown`: confirm server config).
- **Dependencies:** PLAT-130.
- **Acceptance:**
  - [ ] The built shell enforces the CSP (probe test).
  - [ ] Web and shell policies match.
- **Test plan:** CSP probe suite in CI.
- **Sources:** `apps/native/src-tauri/tauri.conf.json` (existing code, csp null).
- **Baseline:** [ ] Not set.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-132 IPC boundary and command surface

- **Parent / sub-features:** PLAT-129.
- **What it does:** Every native command the webview can call is registered deliberately, typed at the boundary, and unreachable from untrusted content.
- **Rules and edge cases:**
  1. Commands are registered in `lib.rs` through the plugin set (existing: dialog, fs, http, notification, log, haptics, update plugin, focus plugin, window-state, updater, single-instance).
  2. Bridge wrappers return null on failure instead of throwing into the UI (existing pattern across `apps/web/src/platform/*.ts`).
  3. Command arguments validate on the Rust side; the webview is not trusted input (new rule, matching the zod-validation culture in core).
  4. Remote content never runs in the main window: the window loads the bundled build (`useHttpsScheme: false`, local assets, existing config); any external URL opens in the system browser (new rule).
  5. New commands require a capability grant (PLAT-129) plus a test that calls them (new rule).
- **Data:** None.
- **API and events:** Tauri command surface (existing).
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (existing), bridges `apps/web/src/platform/` (existing).
- **Dependencies:** PLAT-129.
- **Acceptance:**
  - [ ] A command with invalid arguments fails safely.
  - [ ] No external URL renders inside the main window.
- **Test plan:** Command fuzz pass; navigation audit.
- **Sources:** `apps/native/src-tauri/src/lib.rs`, `tauri.conf.json` (existing code).
- **Baseline:** [~] Commands and bridge discipline exist; validation rule is [ ] to audit.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-133 Per-platform webview differences

- **Parent / sub-features:** PLAT-129.
- **What it does:** The same web build runs in WebView2 (Windows), WebKitGTK (Linux), WKWebView (macOS and iOS) and Android System WebView (Android); differences are named and tested.
- **Rules and edge cases:**
  1. WebView2 on Windows is evergreen and bootstrapped at install (PLAT-040); its version is logged in diagnostics (new rule).
  2. Android WebView updates through the Play system; a too-old WebView shows a dated warning with the update path, never a broken app (new rule; minimum version `unknown`, to be set by testing).
  3. WKWebView quirk: its traffic does not count as local network access for the privacy gate (research, summarized), but the app never relies on that exception for sync (DISC-028 rule 3 lists it as an exception we do not use).
  4. WebKitGTK version varies by distro; the install docs name the requirement (PLAT-063).
  5. Rendering differences that break layout are caught by per-webview visual tests at the three breakpoints (PLAT-027).
- **Data:** Webview version strings in diagnostics (device-local).
- **API and events:** None.
- **UI:** Old-webview warning where applicable.
- **Repo placement:** Diagnostics `packages/core/src/doctor.ts` (existing, `unknown`: confirm it records webview versions).
- **Dependencies:** PLAT-027, PLAT-040, PLAT-063.
- **Acceptance:**
  - [ ] Diagnostics record the webview version on each platform.
  - [ ] Visual tests pass per webview.
- **Test plan:** Per-platform visual suite.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.2 (WKWebView exception, summarized); `tauri.conf.json` (existing).
- **Baseline:** [~] Shells run; version logging is [ ].
- **Arabic and RTL:** Warnings localized.

### PLAT-134 Single webview, one process model

- **Parent / sub-features:** PLAT-129.
- **What it does:** The shell runs one main webview window; auxiliary windows (Max Focus lock windows) are app-owned and load only bundled content.
- **Rules and edge cases:**
  1. The config declares one window `main` (existing); Max Focus lock windows are created per monitor at session time (PLAT-044, existing `lock_win.rs`).
  2. Auxiliary windows get capabilities only through explicit configuration, never by default (PLAT-129 rule 5).
  3. Background color is set (`#0a0a0f`, existing) so no white flash appears before the app paints.
  4. A webview crash surfaces a reload affordance, not a dead window (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Crash reload screen.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing), `lock_win.rs` (existing).
- **Dependencies:** PLAT-129, PLAT-044.
- **Acceptance:**
  - [ ] A killed webview process offers reload.
  - [ ] Lock windows never load remote content.
- **Test plan:** Crash-injection test.
- **Sources:** `apps/native/src-tauri/tauri.conf.json`, `lock_win.rs` (existing code).
- **Baseline:** [~] Single-window model exists; crash recovery is [ ].
- **Arabic and RTL:** Crash copy localized.
