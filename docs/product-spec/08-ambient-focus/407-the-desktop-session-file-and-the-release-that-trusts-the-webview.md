# 08.407 Ambient focus: the desktop session file and the release that trusts the webview

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The code is the Max Focus session block of `apps/native/src-tauri/src/focus.rs` (about lines 375 to 600: `MaxSessionSnapshot`, `write_session_file`, `read_session_file`, `clear_session_file`, `session_file_path`, `restore_persisted_max_session`, `focus_session_apply`, `focus_session_status`, `focus_session_release`, `is_session_unlock_reason`). The web resume rule is `packages/core/src/focus-lock/resume.ts`, and the end event is heard by `apps/web/src/components/MaxFocusReportCard.tsx` (AMB-39800 covers the card). The Windows hook and lock windows are in the 25 lane and are not specified here. The Android calls are AMB-405xx.

### AMB-40700 Actuators that no web code calls

- **Parent / sub-features:** child of AMB-900, children AMB-40700.1 (the callers), AMB-40700.2 (the event), AMB-40700.3 (the web owner)
- **What it does:** Records that the three session commands are registered and have no caller in the web code, and sets who must call them.
- **Rules and edge cases:**
  - 1. `focus_session_apply`, `focus_session_status` and `focus_session_release` are registered Tauri commands. A search of `apps` and `packages` for their names found the Rust file, the registration in `lib.rs` and a comment in `resume.ts`. It found no call from a page, hook or wrapper.
  - 2. The report card listens for the `max-focus://released` event that only `focus_session_release` emits, so the listener has nothing to hear on a real device.
  - 3. The comments in the Rust file say the web layer owns the state machine and calls these as actuators. The machine is in `packages/core/src/focus-lock/session.ts` (pure code).
  - 4. A desktop session starts the lock windows through a new web wrapper that applies the snapshot, and ends them with a reason from the machine.
  - 5. The wrapper returns null off the Windows shell, as the Android wrappers do (AMB-40500).
  - 6. The wrapper is the only place that builds the snapshot, so the field names stay in step with the Rust struct (see AMB-40701).
  - 7. A test starts a session on a stubbed shell and reads one invoke of the apply command.
- **Data:** `MaxSessionSnapshot`.
- **API and events:** `focus_session_apply`, `focus_session_status`, `focus_session_release`, `max-focus://applied`, `max-focus://released`.
- **UI:** the focus page session start and end.
- **Repo placement:** `apps/web/src/platform/` (a new wrapper), `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-900, AMB-40500.
- **Acceptance:**
  - [ ] A wrapper calls apply at start.
  - [ ] The end calls release with a reason.
  - [ ] The report card hears the event.
  - [ ] Off Windows the wrapper returns null.
  - [ ] A test reads one invoke.
- **Test plan:** component test (stub shell), manual script on Windows (start, end, read the card).
- **Sources:** `apps/native/src-tauri/src/focus.rs`, `apps/native/src-tauri/src/lib.rs`, `packages/core/src/focus-lock/resume.ts`, `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Baseline:** `[x]` the three commands, their registration and the event names as read; `[ ]` any caller (a text search of `apps` and `packages`, not run on generated code, and the web build output was not searched).
- **Arabic and RTL:** None.

### AMB-40701 Three time fields that the native side stores and never reads

- **Parent / sub-features:** child of AMB-40700, children AMB-40701.1 (the fields), AMB-40701.2 (the cap), AMB-40701.3 (the clock)
- **What it does:** Sets who ends a session by time, since the snapshot carries the plan, the hard cap and a monotonic anchor and nothing in Rust compares them with a clock.
- **Rules and edge cases:**
  - 1. The snapshot has `planned_end_ms`, `hard_cap_at_ms` and `mono_anchor_ms`. The only uses found in the Rust files are the struct, the tests and the serde round trip.
  - 2. So the lock windows end only when the web layer calls release. If the webview is closed, crashed or stuck, no native timer ends the lock at the cap.
  - 3. The restore path loads a snapshot and does not look at its end time, so a file from a session that ended long ago still fills `session` in the status.
  - 4. A watchdog thread on the native side compares the hard cap with the system clock and releases with the reason `timer`. A clock set back by hand cannot extend the cap, since the anchor is monotonic.
  - 5. The native check uses the anchor and the elapsed monotonic time, and the wall clock only to show the end time.
  - 6. A reboot resets the monotonic clock, so the anchor is read with the saved wall time at the restore (the web rule in `resume.ts` decides, AMB-40702).
  - 7. A test applies a snapshot with a cap 2 seconds ahead and finds the release event with the reason `timer`.
- **Data:** `planned_end_ms`, `hard_cap_at_ms`, `mono_anchor_ms`.
- **API and events:** `max-focus://released` with the reason.
- **UI:** none new.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Dependencies:** AMB-40700.
- **Acceptance:**
  - [ ] A native timer ends the lock at the cap.
  - [ ] A clock change cannot extend it.
  - [ ] The restore ignores an ended session.
  - [ ] The reason is `timer`.
  - [ ] A test covers a 2 second cap.
- **Test plan:** unit (Rust, a short cap), manual script (kill the webview process during a lock).
- **Sources:** `apps/native/src-tauri/src/focus.rs`, `packages/core/src/focus-lock/session.ts`.
- **Baseline:** `[x]` the three fields, their lack of any use outside tests as read in `focus.rs`; `[ ]` a native timer. The Windows watchdog in the earlier part of the file (the one for the admin tier) was read only by name, so another timer may exist there (unverified).
- **Arabic and RTL:** None.

### AMB-40702 A file that fails open and a comment that says closed

- **Parent / sub-features:** child of AMB-40700, children AMB-40702.1 (the read), AMB-40702.2 (the temp path), AMB-40702.3 (the restore time)
- **What it does:** Sets what a damaged or missing session file means.
- **Rules and edge cases:**
  - 1. `read_session_file` returns nothing when the file is absent or does not parse. The comment and the test call this "fail closed".
  - 2. With nothing read, the status reports no session and the lock windows follow their own flag. For a lock this means "treated as unlocked", which fails open, whatever the comment says.
  - 3. For the resume gate on the web side, closed may mean "refuse to resume a session that cannot be proven". The two meanings are mixed in the word, and the spec uses "refuse to resume" and "treat as unlocked" for the two.
  - 4. The restore happens only when `focus_session_status` is called (see the function), and not at the start of the process. A page that never asks for the status never restores.
  - 5. The path is the app data folder, and falls back to a fixed name in the system temp folder if the folder cannot be found. A file in a shared temp folder can be written by another user of the machine on some systems (unverified).
  - 6. The write goes to a temp file and is renamed over the target, so a crash leaves the old file or the new one. The data is not flushed to disk before the rename.
  - 7. A damaged file is moved aside (not deleted) and the status says "session file damaged", so the person and the logs see it.
- **Data:** `<app_data>/max-focus-session.json`.
- **API and events:** `focus_session_status`.
- **UI:** none new.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Dependencies:** AMB-40701.
- **Acceptance:**
  - [ ] The two meanings of closed are named.
  - [ ] A damaged file is kept and reported.
  - [ ] The restore runs at startup.
  - [ ] The temp fallback is private or removed.
  - [ ] The write is flushed before the rename.
- **Test plan:** unit (Rust, a damaged file, a missing file), manual script (kill the app during a write).
- **Sources:** `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` the comment, the `None` on a damaged file, the restore inside the status call, the temp fallback and the unflushed rename as read; `[ ]` startup restore, a kept damaged file and a flush.
- **Arabic and RTL:** None.

### AMB-40703 A release that takes any reason the webview gives it

- **Parent / sub-features:** child of AMB-40700, children AMB-40703.1 (the reasons), AMB-40703.2 (the proof), AMB-40703.3 (the order)
- **What it does:** Sets what the native release checks before it unlocks.
- **Rules and edge cases:**
  - 1. The command accepts five reasons: `timer`, `pin`, `battery`, `failure` and `tamper`. Any other text is refused.
  - 2. It checks the word only. It does not check that the timer has run out, that a PIN was entered or that the battery is low. Any code in the webview can release with `timer` at any moment.
  - 3. That is a design choice that the code comments state (the web machine owns the rules), and it means the lock is as strong as the page. An extension or a script in the page can unlock the lock windows.
  - 4. The old command `focus_lock_release` takes a token and ignores it (`_token`) and clears the lock record. It is the older loopback lock (the loopback entries cover its token) and is not the same path.
  - 5. Release order is: take down the windows, remove the file, take the snapshot, send the event. If taking down the windows fails, the command stops with an error and keeps the file and the snapshot, so the person can try again.
  - 6. The release for `pin` needs the web layer to have checked the PIN (AMB-39200), and the native layer logs the reason and nothing else.
  - 7. A test releases with each of the five reasons and with a sixth, and reads the event body and the file.
- **Data:** the reason string, the snapshot, the session file.
- **API and events:** `focus_session_release`, `max-focus://released`.
- **UI:** none new.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Dependencies:** AMB-40702.
- **Acceptance:**
  - [ ] The trust in the webview is stated in the spec.
  - [ ] Five reasons pass and others fail.
  - [ ] A failed window release keeps the file.
  - [ ] The event carries the reason and the session id.
  - [ ] A test covers each reason.
- **Test plan:** unit (Rust, `is_session_unlock_reason` and the order), manual script (release with a bad reason from the console).
- **Sources:** `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` the five reasons, the word only check, the ignored token on the older command and the order of steps as read; `[ ]` any proof check on the native side. AMB-39200 and the loopback entries are cited for the PIN and the older token path and were not re-read in this pass.
- **Arabic and RTL:** None.

### AMB-40704 Limits of the desktop session file

- **Parent / sub-features:** child of AMB-40703, children AMB-40704.1 (scope), AMB-40704.2 (platform), AMB-40704.3 (privacy)
- **What it does:** Holds the limits of what the file and the commands cover.
- **Rules and edge cases:**
  - 1. The file holds the session id, three time fields, the allowed app list, and a tier. It holds no PIN, no reflection and no site list.
  - 2. The lock windows exist only on Windows. Every other target reports `locked: false` and does nothing for the windows (the code says enforcement there comes from the web gates and the Android actuators).
  - 3. The file does not stop a person from deleting it by hand. A deleted file means no restore, as AMB-40702 says.
  - 4. The allowed app list in the file is the list the web layer merged with the dialer set, and the native layer never widens it (the field comment says so). A missing dialer is a web layer fault (AMB-40501).
  - 5. The `tier` field defaults to none for older files, so a file from before the field exists is read as the plain tier.
  - 6. The events `applied` and `released` carry the snapshot or the reason and the session id and go to the app's own windows.
  - 7. No claim is made about how the lock behaves on a real Windows machine, as none was run.
- **Data:** none new.
- **API and events:** none new.
- **UI:** none new.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Dependencies:** AMB-40703.
- **Acceptance:**
  - [ ] The file's contents are listed.
  - [ ] Non Windows targets report unlocked.
  - [ ] A deleted file is a stated case.
  - [ ] The merge stays on the web side.
  - [ ] Older files read as the plain tier.
- **Test plan:** unit (an old file with no tier), manual script (delete the file mid session).
- **Sources:** `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` the struct fields, the serde default for the tier, the Windows only lock windows and the event names as read; `[ ]` any run on Windows.
- **Arabic and RTL:** None.
