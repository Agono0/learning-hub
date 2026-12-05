# 08.405 Ambient focus: the Android lock task bridge and the dialer check nobody runs

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `apps/web/tests/lock-task.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The web wrapper is `apps/web/src/platform/lock-task.ts`, the Rust commands and `sanitize_packages` are in `apps/native/src-tauri/src/focus.rs`, the Kotlin plugin is `apps/native/src-tauri/gen/android/app/src/main/java/dev/learninghub/app/MaxFocusLockTask.kt`, and the package rules come from `packages/core/src/focus-lock/emergency.ts` (LOK-701). The provisioning panel is AMB-40403 and the accessibility fallback is AMB-40300 and its neighbors. The Windows hook is in the 25 lane.

### AMB-40500 A pin that no screen starts

- **Parent / sub-features:** child of AMB-40403, children AMB-40500.1 (the caller), AMB-40500.2 (the tier choice), AMB-40500.3 (the stop)
- **What it does:** Records that `startLockTask` and `stopLockTask` in the web wrapper are called only by their own test in this pass, and sets who calls them in a session.
- **Rules and edge cases:**
  - 1. A search of `apps` and `packages` for the two wrapper names and the two Rust command names found the wrapper, the Rust definitions, the registration in `lib.rs` and `apps/web/tests/lock-task.test.ts`. No page or hook calls them.
  - 2. So on a Device Owner phone, starting a Max Focus session pins nothing in this reading of the code. Tier 1 exists as a bridge and is not wired to a session start.
  - 3. The wrapper comment says callers route to the Tier 2 watcher when the result is null. No caller exists to route.
  - 4. The session start asks the device which tier it is on (the status command), starts the pin on tier 1 and the watcher on tier 2, and tells the person which one is active.
  - 5. The session end and the emergency exit both call the stop. A session that ends by a crash leaves the pin until the system ends it, as the Kotlin comment says it does when the app is killed.
  - 6. The resume path named in the Kotlin comment (M2-24) re-issues the start at boot. No code for that was found in this pass, and it is unverified.
  - 7. A test starts a session on an Android stub that is an owner and finds one call to the pin.
- **Data:** none stored.
- **API and events:** `focus_android_start_lock_task`, `focus_android_stop_lock_task`.
- **UI:** the focus page session start; states: tier 1, tier 2, neither.
- **Repo placement:** `apps/web/app/focus/page.tsx` and `apps/web/src/platform/lock-task.ts`.
- **Dependencies:** AMB-40403.
- **Acceptance:**
  - [ ] A session start calls the pin on tier 1.
  - [ ] A tier 2 device starts the watcher.
  - [ ] The person is told the active tier.
  - [ ] Every exit calls the stop.
  - [ ] A reboot re-pins, or the spec says it does not.
- **Test plan:** component test (Android stub, owner and not owner), manual script (provision a device, start a session, press home).
- **Sources:** `apps/web/src/platform/lock-task.ts`, `apps/native/src-tauri/src/focus.rs`, `apps/web/tests/lock-task.test.ts`.
- **Baseline:** `[x]` the wrapper, both Rust commands and their registration exist; `[ ]` any caller in the app, a tier choice and a resume path (a text search of `apps` and `packages`, not run on generated code).
- **Arabic and RTL:** The tier line is translated. No direction rule.

### AMB-40501 A dialer rule that three comments promise and no code checks

- **Parent / sub-features:** child of AMB-40500, children AMB-40501.1 (the merge), AMB-40501.2 (the check), AMB-40501.3 (the failure)
- **What it does:** Sets where the emergency dialer is made part of the pinned list, since the web comment, the Rust comment and the Kotlin comment each say another layer checks it.
- **Rules and edge cases:**
  - 1. The web wrapper says the `SYSTEM_ALLOWED_APPS` validation runs on the web side before the call, and the wrapper itself does not run it.
  - 2. The Rust comment says the dialer package must be part of `packages`, and `sanitize_packages` only drops blanks, removes duplicates and checks shape and count.
  - 3. The Kotlin comment says it validates here, and the code filters blanks and rejects an empty list, with no check for a dialer.
  - 4. So the guarantee in LOK-701 holds only if the caller passes `mergeAllowlists(...)`, and the only caller today is a test.
  - 5. The Rust layer adds the dialer set itself when it is missing, or rejects the list with a clear error. It is the one place every caller passes through.
  - 6. The Kotlin layer is the last gate, and it checks that at least one package from the system set is present, since it holds the pin.
  - 7. A test sends a list without any dialer and finds it either completed or rejected, never pinned as given.
- **Data:** the merged package list.
- **API and events:** `focus_android_start_lock_task` with `packages`.
- **UI:** none.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`, `MaxFocusLockTask.kt`, `packages/core/src/focus-lock/emergency.ts`.
- **Dependencies:** AMB-40500, LOK-701.
- **Acceptance:**
  - [ ] A list with no dialer is completed or rejected.
  - [ ] One layer owns the merge.
  - [ ] The comments match the code.
  - [ ] The rejection names the missing package.
  - [ ] A test covers the empty and the dialer free list.
- **Test plan:** unit (Rust, with and without the dialer set), instrumented test on a device (start with a bad list).
- **Sources:** `apps/web/src/platform/lock-task.ts`, `apps/native/src-tauri/src/focus.rs`, `MaxFocusLockTask.kt`, `packages/core/src/focus-lock/emergency.ts`.
- **Baseline:** `[x]` the three comments and the three code bodies are as described in this reading; `[ ]` any check for a dialer in any layer.
- **Arabic and RTL:** None.

### AMB-40502 Package names that pass the shape check and fail the platform

- **Parent / sub-features:** child of AMB-40500, children AMB-40502.1 (the shape), AMB-40502.2 (the Windows names), AMB-40502.3 (the cap)
- **What it does:** Sets what the Rust check accepts and what it turns away, since a wrong entry fails the whole start.
- **Rules and edge cases:**
  - 1. A package passes when it is at most 255 characters, has a dot, and every part starts with a letter and holds letters, digits or underscores.
  - 2. A hyphen fails, so a Windows program name such as `learning-hub.exe` fails on the hyphen. The package entry exports a Windows list under the same name as the dialer list (LOK-902), and passing that list here would reject the start.
  - 3. One bad entry returns an error for the whole list, with the text "invalid Android package name in allowlist" and no word on which entry.
  - 4. The cap is 64 packages and is checked as each entry is added, so the error is the same for 65 valid names.
  - 5. Capital letters pass here, while the web merge lowercases names (`normalizeAppName`), so two spellings can become one entry or two, depending on which layer ran first.
  - 6. The error names the first bad entry and the cap, so the person can fix a preset (AMB-39400 covers presets).
  - 7. A part may not be a Java keyword on some tools. The shape check does not test that, and it is not needed for lock task (unverified).
- **Data:** `packages: string[]`.
- **API and events:** `focus_android_start_lock_task`, and the watcher start that shares `sanitize_packages`.
- **UI:** an error line on the session start.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Dependencies:** AMB-40501.
- **Acceptance:**
  - [ ] An error names the bad entry.
  - [ ] The cap error is its own text.
  - [ ] Case is folded once, in one layer.
  - [ ] Windows names never reach the Android call.
  - [ ] A test covers a hyphen, a capital and 65 entries.
- **Test plan:** unit (Rust, six lists), manual script (save a preset with a hyphen name, start a session).
- **Sources:** `apps/native/src-tauri/src/focus.rs`, `packages/core/src/focus-lock/emergency.ts`, `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` the shape rule, the cap of 64 and the one line error as read; `[ ]` an error that names the entry and the single case fold.
- **Arabic and RTL:** The error text is translated. Package names stay left to right.

### AMB-40503 What the status command offers and nothing exposes

- **Parent / sub-features:** child of AMB-40500, children AMB-40503.1 (the command), AMB-40503.2 (the panel), AMB-40503.3 (the packages)
- **What it does:** Sets what the person can see about the pin, since the Kotlin plugin has a status command that no Rust command or wrapper reaches.
- **Rules and edge cases:**
  - 1. The Kotlin class has `lockTaskStatus`, which returns the package name, the owner flag, the permitted flag and, for an owner, the pinned package list.
  - 2. The Rust file registers a status command for the owner check (`focus_android_provision_status`, via a different Kotlin class) and none for the lock task status. A search found no Rust command that calls `lockTaskStatus`.
  - 3. The provisioning panel (AMB-40403) therefore shows owner or not, and never whether a pin is on or which packages it holds.
  - 4. The wrapper's start result echoes the packages, and nothing keeps that value for the page.
  - 5. A status line on the session page reads "Pinned to 12 apps" and lists them on tap, so a person who cannot reach an app knows why.
  - 6. The count includes the system apps the merge added, and the line says so.
  - 7. When the status says no pin during a session, the page offers a restart.
- **Data:** `{packageName, isDeviceOwner, isLockTaskPermitted, packages?}`.
- **API and events:** a new Rust command for the status (proposal).
- **UI:** a status line on the session page; states: pinned, not pinned, not an owner.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`, `apps/web/src/platform/lock-task.ts`.
- **Dependencies:** AMB-40500, AMB-40403.
- **Acceptance:**
  - [ ] A Rust command reaches the status.
  - [ ] The line shows the count and the list.
  - [ ] System apps are marked.
  - [ ] A missing pin offers a restart.
  - [ ] The status is read at session start and on focus.
- **Test plan:** unit (the wrapper with a mocked invoke), manual script (open the page during a pin).
- **Sources:** `MaxFocusLockTask.kt`, `apps/native/src-tauri/src/focus.rs`, `apps/native/src-tauri/src/lib.rs`.
- **Baseline:** `[x]` the Kotlin status body and the absence of a Rust caller in the files read; `[ ]` the command, the line and the restart. Rule 7 is a proposal.
- **Arabic and RTL:** The count uses locale digits. The list follows the page direction.

### AMB-40504 Limits of the lock task bridge

- **Parent / sub-features:** child of AMB-40503, children AMB-40504.1 (the platform), AMB-40504.2 (the owner), AMB-40504.3 (the exit)
- **What it does:** Holds the limits of what the pin can do and what the code claims.
- **Rules and edge cases:**
  - 1. The pin works only for a Device Owner. The Kotlin start rejects any other device with a pointer to `docs/LIMITATIONS.md`.
  - 2. The wrapper turns every failure into null and tells the caller nothing about the reason, so a missing owner and a bad list look alike.
  - 3. The stop is safe to call when nothing is pinned, because the Kotlin catches the state error and resolves.
  - 4. The web stop returns false on a failed call and null off Android, so the three results are told apart by the caller.
  - 5. The pin lists the app's own package only if the caller passes it. Whether Android then refuses the start was not checked in this pass, and is unverified.
  - 6. The Windows hook and the macOS and Linux paths are outside this file. The native start command answers an error text off Android.
  - 7. No claim is made of stopping a person from a factory reset or a power-off, which no lock task does.
- **Data:** none.
- **API and events:** none new.
- **UI:** none new.
- **Repo placement:** `apps/web/src/platform/lock-task.ts`, `MaxFocusLockTask.kt`.
- **Dependencies:** AMB-40503.
- **Acceptance:**
  - [ ] The wrapper returns a reason with null.
  - [ ] A stop with no pin is quiet.
  - [ ] The three stop results are handled.
  - [ ] The app's own package is part of the list or is added.
  - [ ] No wipe or power claim is made.
- **Test plan:** unit (the wrapper with a rejecting invoke), manual script (stop twice in a row).
- **Sources:** `apps/web/src/platform/lock-task.ts`, `MaxFocusLockTask.kt`, `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` the owner rejection, the null on failure, the idempotent stop and the three stop results; `[ ]` a reason with the null and a check of the app's own package.
- **Arabic and RTL:** None.
