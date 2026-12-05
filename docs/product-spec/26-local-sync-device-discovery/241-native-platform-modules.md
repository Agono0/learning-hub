# Device sync: native platform modules (idle, lock hardening, lock windows, loopback, OTA update)

**Status:** reachable - `packages/core/src/tasks/idle.ts` exists and the import graph reaches it; `packages/core/tests/tasks-idle.test.ts` imports it; not driven in a browser.

Grounded in `apps/native/src-tauri/src/{idle.rs,lock_watchdog.rs,lock_win.rs,loopback_http.rs,update.rs}` (read this session).

### DISC-1076 Idle detection contract

- **What it does:** `apps/native/src-tauri/src/idle.rs` (77 lines) reports how long since the last user input via one command, `system_idle_ms`.
- **Repo placement:** `apps/native/src-tauri/src/idle.rs`.
- **Rules:**
  - The webview feeds the value to the core idle gate (`packages/core/src/tasks/idle.ts`), which classifies the gap and offers the classify dialog; tracking never silently absorbs dead time; Windows reads GetLastInputInfo via a self-contained extern binding; non-Windows desktop targets report available false and the webview hides the dialog.
  - The header's S3-33 and S3-78 ticket labels are recorded descriptively.
- **Acceptance:**
  - [ ] Dead time is never auto-tracked.
  - [ ] Unsupported platforms report unavailable.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/idle.rs` shipped.
- **Dependencies:** user32/kernel32 on Windows.
- **Cross-references:** Duplicate of PLAT-1256 (canonical) for the same subject.
- **Notes:** Native half of the idle gate.

### DISC-1077 Task Manager lock watchdog contract

- **What it does:** `apps/native/src-tauri/src/lock_watchdog.rs` (255 lines) is the admin-tier Max Focus hardening: the DisableTaskMgr policy plus a re-assert watchdog.
- **Repo placement:** `apps/native/src-tauri/src/lock_watchdog.rs`.
- **Rules:**
  - When the caller opts in (optional elevation per session, the recorded locked decision), the per-user policy value is set so Task Manager cannot launch, and a watchdog thread re-asserts it every interval for the session's life; the restore guarantee is structural: the returned TaskMgrGuard writes the value back to 0 in its Drop implementation, so panics, early returns, and normal release all restore it.
  - The header's M2-08 ticket label is recorded descriptively.
- **Acceptance:**
  - [ ] The policy restores on every exit path.
  - [ ] Hardening is opt-in per session.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_watchdog.rs` shipped.
- **Dependencies:** Windows registry.
- **Notes:** Drop-based restore is the load-bearing design.

### DISC-1078 Lock windows contract

- **What it does:** `apps/native/src-tauri/src/lock_win.rs` (623 lines) renders Max Focus lock windows: topmost fullscreen windows across all monitors for the session.
- **Repo placement:** `apps/native/src-tauri/src/lock_win.rs`.
- **Rules:**
  - Built with Tauri's own window APIs, one borderless always-on-top fullscreen window per monitor, zero new dependencies; each lock window loads the bundled app shell so the early-exit gate and disclosure screens render as content, not a black rectangle; apply and release are both idempotent so a crashed session cleans up on the next call; unit-testable pieces (coverage math, label matching, prefix rules) are plain functions.
  - The header's M2-05, M2-17, M2-18, and M2-24 ticket labels are recorded descriptively.
- **Acceptance:**
  - [ ] Every monitor gets a lock window.
  - [ ] Apply and release are idempotent.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_win.rs` shipped.
- **Dependencies:** Tauri window APIs.
- **Cross-references:** PLAT-1258 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Windows desktop only; mobile uses web-layer gates per the lib.rs header.

### DISC-1079 Loopback HTTP helpers contract

- **What it does:** `apps/native/src-tauri/src/loopback_http.rs` (443 lines) provides std-only helpers for the Max Focus loopback server.
- **Repo placement:** `apps/native/src-tauri/src/loopback_http.rs`.
- **Rules:**
  - Kept free of Tauri so it compiles and tests on its own; adds a constant-time token comparison (no early return on mismatch or length difference), a bounded request read (total deadline, byte cap, read/write timeouts), and a connection cap via ConnGuard; local resource and timing hardening only: it does not authenticate who owns the port and does not change the pairing model.
- **Acceptance:**
  - [ ] Token comparison is constant-time.
  - [ ] Idle clients free their threads.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/loopback_http.rs` shipped.
- **Dependencies:** std only.
- **Notes:** Serves DISC-1075's pairing server.

### DISC-1080 Delta OTA update contract

- **What it does:** `apps/native/src-tauri/src/update.rs` (3008 lines) is the delta-OTA update module: channel pointer and build manifest contracts, minisign (Ed25519) signature verification, and sha256 per-file verification.
- **Repo placement:** `apps/native/src-tauri/src/update.rs`.
- **Rules:**
  - Contracts mirror `packages/core/src/update/index.ts`, the single source of truth (see docs/updates.md); the native layer owns verification and never degrades it to a warning: an unverified signature or sha256 mismatch is hostile input and aborts the update; fetching uses blocking std-only ureq with https enforced before every request, mirroring assertHttps in core; A/B slot download, the atomic pointer file, and boot-confirm rollback are recorded as their ticket phases.
  - The header's O1-02, O1-03, and O1-05 ticket labels are recorded descriptively.
- **Acceptance:**
  - [ ] Bad signatures abort, never warn-and-install.
  - [ ] https is enforced per request.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/update.rs` shipped.
- **Dependencies:** `minisign-verify`, `sha2`, `ureq`.
- **Cross-references:** PLAT-1259 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Native half of the update notes flow in PLAT-1513.
