# Max Focus Windows enforcement contracts

Grounded in `apps/native/src-tauri/src/focus.rs`, `lock_win.rs`, and `lock_watchdog.rs` (read this session).

### PLAT-934 Foreground watchdog evaluation order

- **What it does:** On Windows, a dedicated thread wakes every 1 second, identifies the foreground window's process image name, and decides whether to minimize it, applying a fixed evaluation order that determines which apps survive a Max Focus session.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs` (`start_watchdog`, Windows-only; a non-Windows stub compiles elsewhere).
- **Rules:**
  - Cadence is 1 second per pass; the thread exits nothing and simply `continue`s when no lock is active, so an idle watchdog costs one sleep loop.
  - Process identity comes from `QueryFullProcessImageNameW` with `PROCESS_QUERY_LIMITED_INFORMATION`; any failure to open or query the process skips that pass rather than erroring.
  - A hard-coded system skip list (including `dwm.exe` and `taskmgr.exe`) is never minimized; this is why Task Manager requires the separate DisableTaskMgr hardening instead of the watchdog.
  - The user allowlist matches on the lowercased executable basename (the path portion is stripped with a `rsplit` on backslash), so entries must be exe names, not paths or display names.
  - `chrome.exe` gets a carve-out: it counts as allowed only when a loopback heartbeat from the paired extension arrived within the last 90 seconds; a stale or absent heartbeat makes Chrome minimizable like any other app.
  - An unallowed foreground window is minimized with `SW_MINIMIZE`; only when the lock's `strict` flag is set does the watchdog also post `WM_CLOSE` to the window.
- **Acceptance:**
  - [ ] With no allowlist, foregrounding File Explorer gets it minimized within 2 seconds.
  - [ ] Allowlisting `notepad.exe` as a bare name keeps Notepad foregroundable; allowlisting a full path does not.
  - [ ] Killing the extension's heartbeat makes Chrome minimizable after at most 91 seconds.
  - [ ] With `strict: false`, no window ever receives `WM_CLOSE` from the watchdog.
- **Baseline:** [x] Implemented: `start_watchdog` in `apps/native/src-tauri/src/focus.rs` shipped.
- **Dependencies:** PLAT-935 (the lock payload carrying apps and strict), PLAT-047 (the loopback server supplying heartbeats).
- **Notes:** The watchdog runs only while a lock payload exists; releasing the lock leaves the thread sleeping through no-op passes.

### PLAT-935 Focus lock command semantics

- **What it does:** The `focus_lock_*` Tauri commands hold the session lock state behind one mutex and define what apply, release, and status actually do today, including one recorded sharp edge: release does not check its token.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs` (commands `focus_lock_apply`, `focus_lock_release`, `focus_lock_status`).
- **Rules:**
  - `focus_lock_apply` stores the payload (ends_at, apps, domains, token, strict), seeds `last_heartbeat` to the apply instant (so Chrome starts allowed), and starts the loopback server and watchdog; it is safe to call again to replace a lock.
  - `focus_lock_release` clears the lock but does not validate its `_token` parameter: the underscore-prefixed argument is accepted and ignored. Any caller holding the IPC channel can release. This is current shipped behavior, recorded here so a future token check is a deliberate, tested change.
  - The `FocusLockStatus` returned by apply reports `active: true`, the payload's `ends_at`, `watchdog_active: true`, and `last_heartbeat_at: None`; the heartbeat timestamp only appears in later status reads.
  - All state lives in one `OnceLock<Arc<Mutex<FocusState>>>`; there is no persistence, so an app restart clears any lock (resume is the web layer's job via a fresh apply).
  - Errors surface as `Err(String)` to the web layer; the commands never panic across the IPC boundary.
- **Acceptance:**
  - [ ] Two consecutive applies leave exactly one active lock (the second payload).
  - [ ] Release with any string token succeeds and clears the lock (documents the ignored token).
  - [ ] Status immediately after apply shows `last_heartbeat_at` as null.
  - [ ] After an app restart mid-session, status shows no active lock.
- **Baseline:** [x] Implemented: commands shipped in `apps/native/src-tauri/src/focus.rs`; the ignored-token behavior is present in the shipped source.
- **Dependencies:** PLAT-934; PLAT-132 (the IPC boundary these commands sit on).
- **Notes:** If a token check is added later, it must compare against the stored payload's token and reject mismatches with an error, and this entry must be updated.

### PLAT-936 Lock window lifecycle convergence

- **What it does:** `apply_lock_windows` / `release_lock_windows` manage one borderless, always-on-top, fullscreen lock window per monitor, and both are idempotent so a crashed session's leftovers always converge back to a known state.
- **Repo placement:** `apps/native/src-tauri/src/lock_win.rs` (Windows-only module).
- **Rules:**
  - Every lock window's label starts with the prefix `max-focus-lock`; `webview_windows()` filtering and the web layer both key off this prefix, and it must stay in sync with docs/max-focus.md.
  - Apply closes any stale lock windows first (from a crashed session), then creates exactly one window per currently available monitor, so apply-after-crash converges instead of stacking windows.
  - Zero detected monitors is an error ("no monitors detected"), not a silent success; a session that cannot black out the screen must surface that.
  - Windows are built with Tauri's own window APIs only: no raw Win32, no new Cargo dependencies; each loads the bundled app shell so the blackout carries real content (early-exit gate, disclosures), not a plain rectangle.
  - Release is idempotent and is the same call the next apply makes internally; the M2-24 resume path depends on this.
  - The tier-2 variant acquires DisableTaskMgr hardening before creating windows, and a failed hardening write still proceeds at tier 1 (see PLAT-937).
- **Acceptance:**
  - [ ] Kill the app mid-session, relaunch, and call apply: exactly one lock window exists per monitor afterward.
  - [ ] Calling release twice in a row returns Ok both times.
  - [ ] Every created window's label begins with `max-focus-lock` (checked via the manager's window list).
  - [ ] Apply with monitors unplugged and zero reported returns an error mentioning monitors.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_win.rs` shipped.
- **Dependencies:** PLAT-044 (the feature-level entry this contract grounds), PLAT-935.
- **Notes:** Unit-testable pieces (coverage math, label matching, prefix rules) are plain functions; window creation is covered by CI compilation and the M2-30 e2e smoke.

### PLAT-937 DisableTaskMgr registry mechanics and failure semantics

- **What it does:** Tier-2 (admin) sessions set the per-user `DisableTaskMgr` policy and re-assert it on a watchdog interval, with a structural restore guarantee and a deliberate "unavailable is not failure" contract.
- **Repo placement:** `apps/native/src-tauri/src/lock_watchdog.rs`.
- **Rules:**
  - The write targets HKCU (`Software\Microsoft\Windows\CurrentVersion\Policies\System`, value `DisableTaskMgr`, DWORD 1); HKCU is the elevated user's hive, so no admin-token juggling is needed for the write itself.
  - The Policies\System key is created when absent (`RegCreateKeyExW`); opening an absent key would make hardening silently unavailable exactly on the clean machines that need it.
  - `set_disable_task_mgr` returns `false` on any registry failure (for example group policy blocking the key), and the caller treats `false` as "hardening unavailable" and proceeds at tier 1; it is never a session failure.
  - A watchdog thread re-asserts the value every `WATCHDOG_INTERVAL_MS` (2000 ms) for the session's life, so anything that resets the policy is put back within one interval; Task Manager launches in between are still caught by the M2-07 refocus loop.
  - The watchdog is a thread in this process, not a separate executable: the drop guard covers everything a second process would, with no binary to sign or child to clean up (decision recorded in docs/handoffs/M2-08.md).
  - Restore is structural: `TaskMgrGuard` writes the value back to 0 in `Drop`, which runs on panics, early returns, and normal release; only `std::process::abort` skips it, and the next session's apply re-asserts correct state anyway.
  - The module uses self-contained extern bindings to advapi32 and kernel32 with no extra Cargo features, the same pattern as idle.rs.
- **Acceptance:**
  - [ ] During a tier-2 session, launching Task Manager fails and the policy value reads 1.
  - [ ] Deleting the policy value mid-session results in it being re-created within 2 seconds.
  - [ ] Ending the session (normal, early-return, or induced panic) leaves the value at 0.
  - [ ] On a machine where the policy key is blocked, the session still starts at tier 1 and reports hardening unavailable.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_watchdog.rs` shipped.
- **Dependencies:** PLAT-936 (the caller), PLAT-046 (the feature-level entry this contract grounds).
- **Notes:** The 2-second interval is a documented tradeoff: shorter hammers the registry, longer widens the gap the refocus loop must cover.
