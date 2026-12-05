# Idle reporting, keyboard suppression, and update download contracts

**Status:** reachable - `packages/core/src/tasks/idle.ts` exists and the import graph reaches it; `packages/core/tests/tasks-idle.test.ts` imports it; not driven in a browser.

Grounded in `apps/native/src-tauri/src/idle.rs`, `lock_win.rs`, and `update.rs` (read this session).

### PLAT-942 System idle reporting contract

- **What it does:** One command, `system_idle_ms`, reports how long it has been since the last user input, feeding the webview's core idle gate; the native layer reports honestly and never interprets the gap itself.
- **Repo placement:** `apps/native/src-tauri/src/idle.rs` (S3-33; handoff in docs/handoffs/S3-33-S3-78.md).
- **Rules:**
  - The return shape is `IdleStatus { idle_ms, available }`; `idle_ms` is 0 when unknown, never a guess.
  - `available: false` means the platform cannot report idle, and the webview then hides the classify dialog entirely; an unavailable platform must not be reported as idle 0 or as permanently active.
  - Windows reads `GetLastInputInfo` through a self-contained user32/kernel32 extern binding with no extra crate features; a cleaner windows-crate feature upgrade is documented as optional, not required.
  - Tick arithmetic uses `wrapping_sub` because the millisecond counter wraps at about 49.7 days; the subtraction stays correct for any idle window well under the wrap distance, and this trick must not be "cleaned up" into a plain subtract.
  - Classification of the gap happens in `packages/core/src/tasks/idle.ts` (the S3-78 dialog); the native command never decides what idle means, so tracking never silently absorbs dead time.
  - Non-Windows desktop targets return `available: false` today; mobile idle is not reported through this command at all.
- **Acceptance:**
  - [ ] On Windows with no input for 60 seconds, `system_idle_ms` reports roughly 60,000 ms with `available: true`.
  - [ ] On macOS or Linux the command reports `available: false` and the webview shows no idle dialog.
  - [ ] A simulated tick wrap (last input near the wrap boundary) yields a small positive idle value, not a huge one.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/idle.rs` shipped.
- **Dependencies:** PLAT-043 (the focus-gate feature entry), DISC-388 (task time truth the idle dialog protects).
- **Notes:** The honest-unavailable rule is what keeps the dialog from nagging users on platforms where the number would be fiction.

### PLAT-943 Lock window keyboard suppression scope

- **What it does:** While lock windows are up, a low-level keyboard hook swallows exactly the OS-shell escapes a fullscreen window cannot block on its own, and a pure, testable decision function defines the scope so nothing else is eaten.
- **Repo placement:** `apps/native/src-tauri/src/lock_win.rs` (`should_swallow_key`, `key_hooks`, Windows-only).
- **Rules:**
  - The swallowed set is exactly: the Win key (either side), Alt+Tab, Alt+F4, and Ctrl+Esc. Everything else, including plain Alt, plain Esc, plain F4, all typing, and the emergency dialer's own keys, passes through untouched.
  - `should_swallow_key` is a pure function over `(vk_code, alt_down, ctrl_down, win_key)` with the virtual-key codes duplicated as plain consts, so the decision logic is unit-tested without the windows crate.
  - Alt state comes from the hook's `LLKHF_ALTDOWN` flag; Ctrl state is tracked by the hook itself via VK_CONTROL events; the two sources must not be swapped.
  - The hook installs with the lock windows and is removed on release in the same call path that closes the windows, so a released session can never leave keys swallowed.
  - Lock windows are created `focused(false)` so they never steal focus from the session UI, and `skip_taskbar(true)` keeps them out of the taskbar; decorations, resizable, and always-on-top are all fixed at build.
  - `normalize_process_name` (lowercase, `.exe` suffix stripped) is the single normalizer for allowlist comparisons; the session allowlist is authored without the suffix.
- **Acceptance:**
  - [ ] With locks up, Win, Alt+Tab, Alt+F4, and Ctrl+Esc do nothing; typing and plain Esc work.
  - [ ] After release, all four escapes work immediately with no app restart.
  - [ ] Unit tests pin the swallow set: plain F4 and plain Tab return false from `should_swallow_key`.
  - [ ] `normalize_process_name('C:\\Apps\\Notepad.EXE')` yields `c:\\apps\\notepad` semantics for comparison (lowercased, suffix stripped).
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/lock_win.rs` shipped with tests around the pure decision.
- **Dependencies:** PLAT-936 (the window lifecycle the hook joins), PLAT-934.
- **Notes:** Widening the swallow set is a product decision (docs/max-focus.md locked decisions), not a drive-by code change.

### PLAT-944 Resumable update download offsets

- **What it does:** update.rs resumes interrupted artifact downloads instead of restarting them, deriving the resume point from the bytes already on disk and requesting only the remainder.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (`range_header`, `resume_offset`, `download_to_inactive_slot`).
- **Rules:**
  - `resume_offset` reads the destination file's current length; a partial file from an interrupted download is the resume point, and a missing file means offset 0.
  - `range_header(start)` builds the HTTP Range request from that offset; the server response must be honored only when it actually resumes (206 with the requested range), otherwise the download restarts from zero rather than appending to a mismatched prefix.
  - Resumed bytes append to the existing file; they never write to a second copy that then has to be reconciled.
  - The per-read timeout policy of the download agent (PLAT-940) still applies to resumed transfers: silence for 30 seconds aborts, progress never does.
  - The completed file still passes sha256 verification against the manifest before it counts; a resumed download that fails hash verification is discarded, not repaired in place.
- **Acceptance:**
  - [ ] Interrupting a 21 MB download at 8 MB and retrying requests bytes from offset 8 MB.
  - [ ] A server that ignores the Range header causes a clean restart from offset 0, not a corrupted file.
  - [ ] A completed resumed download verifies against the manifest hash exactly like a fresh one.
  - [ ] A tampered partial file fails hash verification and is discarded.
- **Baseline:** [x] Implemented: offset helpers in `apps/native/src-tauri/src/update.rs` shipped.
- **Dependencies:** PLAT-940, PLAT-941 (verification that gates completion), PLAT-122 (the slot the bytes land in).
- **Notes:** Resumability exists because the Android APK is large and nightly downloads run on real networks; removing it regresses every slow-connection update.

### PLAT-945 Update metadata parsing and URL derivation

- **What it does:** The update module parses channel pointers and build manifests from JSON, derives the file base URL from the manifest URL, and fetches each through the metadata agent, with every parse failure typed as an `UpdateError` rather than a panic.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (`parse_pointer`, `parse_manifest`, `fetch_pointer`, `fetch_manifest`, `files_base_url`).
- **Rules:**
  - Each channel resolves through its own pointer file name (`pointer_file` on the channel); the pointer JSON parses into `UpdatePointer` and names the manifest URL.
  - `parse_pointer` and `parse_manifest` return typed `Result`s; malformed JSON, missing fields, or wrong types are `UpdateError` values, never panics, because this JSON is network input.
  - `fetch_manifest` returns both the parsed manifest and the raw response text; the raw text is what signature verification covers, so verification never re-serializes.
  - `files_base_url` derives the download prefix from the manifest URL (the manifest and its files are co-located); a manifest that cannot yield a base URL is an error, not a guess.
  - Manifest shapes mirror the core contract (`UpdateManifest`, `UpdateFile`, `UpdatePatch`, `UpdateAndroidPackage`); field renames land in core first and both sides change together.
  - All metadata fetches go through the shared metadata agent (10s connect, 30s total); no per-call clients.
- **Acceptance:**
  - [ ] A pointer file with truncated JSON yields a typed error and no fetch of a manifest.
  - [ ] Signature verification over the raw manifest text passes while re-serialized JSON would not be used.
  - [ ] A manifest at `https://host/nightly/manifest.json` derives file URLs under `https://host/nightly/`.
  - [ ] A manifest URL with no path parent produces an `UpdateError`.
- **Baseline:** [x] Implemented: parsing and derivation in `apps/native/src-tauri/src/update.rs` shipped.
- **Dependencies:** PLAT-940, PLAT-941.
- **Notes:** Keeping the raw text next to the parsed struct is the signature-verification invariant; refactors that drop the raw text break verification silently.
