# Platform contracts: native Tauri shell

**Status:** reachable - `packages/core/src/tasks/idle.ts` exists and the import graph reaches it; `packages/core/tests/tasks-idle.test.ts` imports it; not driven in a browser.

Grounded in `apps/native/src-tauri/src/{main.rs,lib.rs,focus.rs,idle.rs,lock_watchdog.rs,lock_win.rs}` (read this session).

### PLAT-1254 Native thin-shell contract

- **What it does:** apps/native/src-tauri/src/lib.rs (385 lines) and main.rs (6 lines) define the native shell: deliberately thin, because the entire app (UI and backend on sqlite-wasm persisted in OPFS) lives in the shared web bundle from apps/web.
- **Repo placement:** `apps/native/src-tauri/src/{main,lib}.rs`.
- **Rules:**
  - Rust provides only what a webview cannot: native dialogs, file writes, notifications, haptics, logging, and window management.
  - Every change to the web bundle ships to Windows and Android unchanged.
  - main.rs hides the console window on Windows release builds and delegates to the lib.
- **Acceptance:**
  - [ ] The shell contains no business logic duplicated from core.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/{main,lib}.rs` shipped.
- **Dependencies:** PLAT-994.
- **Notes:** The thin shell is the cross-platform strategy: one bundle, native capabilities injected at the edges.

### PLAT-1255 Max Focus native enforcement contract

- **What it does:** apps/native/src-tauri/src/focus.rs (1080 lines) implements two-layer Max Focus enforcement on Windows: the loopback pairing server for the extension, and a foreground window watchdog.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Rules:**
  - Layer 1: a local HTTP loopback server on 127.0.0.1:47615 paired with the Chrome MV3 extension (PLAT-1239).
  - Layer 2: a watchdog minimizing unpermitted desktop applications.
  - The loopback port matches the extension's DEFAULT_PORT (PLAT-1243).
- **Acceptance:**
  - [ ] The loopback server answers the extension's pairing protocol.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/focus.rs` shipped.
- **Dependencies:** PLAT-1240, LSYN-001.
- **Notes:** Extension and watchdog cover different escape routes: browser tabs and desktop apps.

### PLAT-1256 Idle detection contract

- **What it does:** apps/native/src-tauri/src/idle.rs (77 lines) reports system idle time to the webview for the core idle gate (the header cites the repo's own S3-33/S3-78 tickets).
- **Repo placement:** `apps/native/src-tauri/src/idle.rs` feeding `packages/core/src/tasks/idle.ts`.
- **Rules:**
  - One command, system_idle_ms, reports time since last input.
  - Windows reads GetLastInputInfo via a self-contained extern binding with no extra crate features.
  - Non-Windows targets report available: false and the webview hides the classify dialog.
  - Tracking never silently absorbs dead time; the core gate classifies the gap and offers the dialog.
- **Acceptance:**
  - [ ] Unavailable platforms report available: false instead of failing.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/idle.rs` shipped.
- **Dependencies:** DISC-715, PLAT-1254.
- **Cross-references:** DISC-1076 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The native side only measures; classification stays in core so every platform applies the same gate.

### PLAT-1257 Admin-tier lock hardening contract

- **What it does:** apps/native/src-tauri/src/lock_watchdog.rs (255 lines) implements the opt-in tier-2 hardening: the DisableTaskMgr policy plus a re-assert watchdog, always restored.
- **Repo placement:** `apps/native/src-tauri/src/lock_watchdog.rs` (the header cites the repo's own M2-08 ticket).
- **Rules:**
  - Opt-in per session with optional elevation; never on by default.
  - The per-user HKCU DisableTaskMgr policy is set to 1 and re-asserted every WATCHDOG_INTERVAL_MS while the session lives.
  - The policy is ALWAYS restored when the session ends.
- **Acceptance:**
  - [ ] Session end restores the policy value.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_watchdog.rs` shipped.
- **Dependencies:** PLAT-1255.
- **Notes:** Re-assertion exists because other tools can reset the policy mid-session; the restore guarantee is what makes the hardening polite.

### PLAT-1258 Lock windows contract

- **What it does:** apps/native/src-tauri/src/lock_win.rs (623 lines) renders topmost fullscreen lock windows across all monitors for the duration of a Max Focus session.
- **Repo placement:** `apps/native/src-tauri/src/lock_win.rs` (the header cites the repo's own M2-05/M2-17/M2-18 tickets).
- **Rules:**
  - One borderless, always-on-top, fullscreen webview window per monitor, built with Tauri's own window APIs and zero new dependencies.
  - Lock windows load the bundled app shell: the early-exit gate (PIN plus reason) and disclosure screens render as content, not a black rectangle.
  - apply_lock_windows and release_lock_windows are idempotent, so a crashed session can recover.
- **Acceptance:**
  - [ ] Apply and release are idempotent.
  - [ ] Every monitor gets a lock window.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_win.rs` shipped.
- **Dependencies:** PLAT-1255, PLAT-1254.
- **Cross-references:** Duplicate of DISC-1078 (canonical) for the same subject.
- **Notes:** Content-filled blackout matters: the exit gate must be reachable during the lock, not after it.
