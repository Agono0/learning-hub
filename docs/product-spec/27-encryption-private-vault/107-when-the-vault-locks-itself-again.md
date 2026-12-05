# 27.107 When the vault locks itself again

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A vault left open is a risk. These entries say when it closes and what stays open.

### ENC-1052 Idle time closes the vault

- **Parent / sub-features:** children ENC-1053, ENC-1054, ENC-1055, ENC-1059
- **What it does:** The vault locks after a period with no input, and the key leaves memory.
- **Rules and edge cases:**
  - 1. The default idle period is 2 minutes, our number, with choices from 30 seconds to 30 minutes.
  - 2. Input means a touch, a key, or a scroll in the app.
  - 3. A test asserts that the key is cleared when the period ends.
  - 4. Lock clears the decrypted text from views before the key is cleared.
  - 5. A background sync that needs no plaintext keeps running.
  - 6. A lock during an edit saves the ciphertext of the draft first.
  - 7. The limits say that the idle period is a balance and a long period raises the risk.
- **Data:** the idle setting.
- **API and events:** vault locked event with the reason.
- **UI:** The idle setting.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-560, ENC-1053, ENC-1054, ENC-1055, ENC-1059
- **Acceptance:**
  - [x] The default is 2 minutes.
  - [x] Input is defined.
  - [x] The clear test exists.
  - [x] Views clear first.
  - [x] Sync continues.
  - [x] Drafts are saved.
  - [x] The balance limit is stated.
- **Test plan:** an idle test, a view test, a copy review.
- **Sources:** our design.
- **Baseline:** AS-BUILT. The rules are in `packages/core/src/private-vault/relock.ts` (shipped on main with #347), which holds the two minute idle default with `IDLE_MIN_MS` and `IDLE_MAX_MS`, `BACKGROUND_DEFAULT_MS`, `PICKER_HOLD_MS`, `normalizeRelock` and `relockReason`. The controller at `apps/web/src/lib/private-vault-controller.ts` and the screen at `/private-vault` were built on this lane's `impl/l5-ui-1` (aadbeff3); the controller owns the timers and clears the key, and the screen arms them: pointer and key input update the last input reading, `visibilitychange` marks the background, and the settings section on that screen saves the periods.
- **Arabic and RTL:** The setting is Arabic.

### ENC-1053 Leaving the app locks sooner

- **Parent / sub-features:** parent ENC-1052
- **What it does:** When the app goes to the background, the vault locks within a shorter time than idle.
- **Rules and edge cases:**
  - 1. The background period defaults to 15 seconds, our number.
  - 2. A call or a picker the person opened keeps the vault open for up to 2 minutes.
  - 3. A test asserts that the background lock fires at the period.
  - 4. Returning inside the period needs no unlock.
  - 5. A person can set the period to zero.
  - 6. The limits say that a zero period costs convenience.
- **Data:** the background setting.
- **API and events:** background lock event.
- **UI:** The background setting.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052
- **Acceptance:**
  - [ ] The default is 15 seconds.
  - [ ] A picker holds the vault open.
  - [ ] The test exists.
  - [ ] Return inside the period is free.
  - [ ] Zero is allowed.
  - [ ] The cost limit is stated.
- **Test plan:** a background test, a picker test, a copy review.
- **Sources:** our design.
- **Baseline:** AS-BUILT: `BACKGROUND_DEFAULT_MS` fifteen seconds, `PICKER_HOLD_MS` two minutes, `relockReason` honouring a held picker but never past that ceiling, and a zero background period accepted by `normalizeRelock` and saved from the `/private-vault` settings section. The zero-period cost is stated on that screen.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1054 Locking on demand

- **Parent / sub-features:** parent ENC-1052
- **What it does:** A person can lock at once from the app, from a shortcut, or by shaking, and the lock is instant.
- **Rules and edge cases:**
  - 1. The lock command clears the key before it returns.
  - 2. A shortcut that locks needs no unlock.
  - 3. A test asserts that the key is gone when the command returns.
  - 4. Locking with unsaved edits saves ciphertext drafts.
  - 5. A lock from the lock screen widget is not offered, since widgets have no key.
  - 6. The limits say that a lock does not close other apps.
- **Data:** none.
- **API and events:** manual lock event.
- **UI:** The lock button.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052
- **Acceptance:**
  - [ ] The key is cleared on return.
  - [ ] A shortcut needs no unlock.
  - [ ] The test exists.
  - [ ] Drafts are saved.
  - [ ] No widget lock is offered.
  - [ ] The other apps limit is stated.
- **Test plan:** a command test, a draft test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` PARTIAL. Added in #983: `lockOnDemand` in `packages/core/src/private-vault/relock.ts` (the key is cleared before the command returns, a ciphertext draft is saved, no widget lock). Missing: the app-side shortcut and shake triggers.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1055 A long task keeps the vault open

- **Parent / sub-features:** parent ENC-1052
- **What it does:** A running export or import holds the vault open only for its own steps, and the lock waits for a safe point.
- **Rules and edge cases:**
  - 1. A task asks for the key per step and releases it after.
  - 2. A task that cannot finish in 10 minutes asks the person again, our number.
  - 3. A test asserts that no task holds the key beyond its step.
  - 4. A lock during a task pauses it at the next safe point.
  - 5. The person sees which task paused.
  - 6. The limits say that a paused task needs the person to resume.
- **Data:** a task state in memory.
- **API and events:** task paused event.
- **UI:** The task list.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052, ENC-1053
- **Acceptance:**
  - [ ] Tasks take keys per step.
  - [ ] A 10 minute limit exists.
  - [ ] The test exists.
  - [ ] Locks pause at safe points.
  - [ ] The task is named.
  - [ ] The resume limit is stated.
- **Test plan:** a step test, a pause test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` PARTIAL. `TASK_STEP_LIMIT_MS` and `tasksOverLimit` already existed in `packages/core/src/private-vault/relock.ts`; `taskPause` was added in #983. Missing: the screen that names the paused task.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1056 Locking on a signal from the device

- **Parent / sub-features:** parent ENC-1052
- **What it does:** Events such as a lock screen, a sleep, a power off, or a user switch lock the vault at once.
- **Rules and edge cases:**
  - 1. The lock on device sleep has no delay.
  - 2. A user switch locks and clears memory.
  - 3. A test asserts that a sleep event clears the key.
  - 4. A missed event is covered by the idle timer.
  - 5. The events handled are listed in the settings screen.
  - 6. The limits say that a platform that does not report an event cannot be handled.
- **Data:** none.
- **API and events:** device lock event.
- **UI:** The event list.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052
- **Acceptance:**
  - [ ] Sleep locks at once.
  - [ ] User switches lock.
  - [ ] The test exists.
  - [ ] The idle timer is a backstop.
  - [ ] Events are listed.
  - [ ] The platform limit is stated.
- **Test plan:** a sleep test, a switch test, a copy review.
- **Sources:** our design.
- **Baseline:** `[x]` DONE in `packages/core/src/private-vault/relock.ts`: `IMMEDIATE_LOCK_EVENTS`, `lockForEvent`, `DEVICE_LOCK_EVENTS` and `missedEventBackstop`. Missing: the settings list that renders the handled events.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1057 Showing the time left

- **Parent / sub-features:** parent ENC-1052
- **What it does:** While the vault is open, a small mark shows it is open, and the time left is available on request.
- **Rules and edge cases:**
  - 1. The mark is visible on every screen of the app.
  - 2. The time left is rounded to 15 seconds.
  - 3. A test asserts that the mark is shown whenever a key is in memory.
  - 4. The mark is not shown when locked.
  - 5. The mark has a text label for screen readers.
  - 6. The limits say that the mark is a hint and not a guarantee.
- **Data:** none.
- **API and events:** none.
- **UI:** The mark.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052
- **Acceptance:**
  - [ ] The mark is on every screen.
  - [ ] Time is rounded.
  - [ ] The test exists.
  - [ ] Locked hides the mark.
  - [ ] A text label exists.
  - [ ] The hint limit is stated.
- **Test plan:** a mark test, a reader test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` PARTIAL. `timeLeftRounded` already existed in `packages/core/src/private-vault/relock.ts`; `openMark` was added in #983. Missing: the visible mark in the app chrome and its screen reader label in the UI.
- **Arabic and RTL:** The mark label is Arabic.

### ENC-1058 A workspace that sets the shortest idle time

- **Parent / sub-features:** parent ENC-1052
- **What it does:** A workspace owner can set a maximum idle period that members cannot exceed.
- **Rules and edge cases:**
  - 1. The member's setting is the lower of their choice and the workspace maximum.
  - 2. The workspace maximum is shown to members.
  - 3. A test asserts that a member cannot set a longer period.
  - 4. A change by the owner applies on the next app start.
  - 5. A member can always choose a shorter period.
  - 6. The limits say that the owner cannot see the member's idle state.
- **Data:** the workspace maximum.
- **API and events:** maximum changed event.
- **UI:** The workspace setting.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052, PRM-1030
- **Acceptance:**
  - [ ] The lower value wins.
  - [ ] Members see the maximum.
  - [ ] The test exists.
  - [ ] Changes apply at start.
  - [ ] Shorter is allowed.
  - [ ] The state limit is stated.
- **Test plan:** a cap test, a start test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` PARTIAL. Added in #983: `workspaceIdleCap` in `packages/core/src/private-vault/relock.ts` (the lower of the member choice and the workspace maximum, inside the product range). Missing: the owner setting and the member view that shows the maximum.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1059 What this cannot promise

- **Parent / sub-features:** parent ENC-1052
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Locking cannot clear what a screen recorder saw.
  - 2. Locking cannot clear what the person copied.
  - 3. Locking cannot protect an open vault during its idle period.
  - 4. Locking cannot close an app that is hung.
  - 5. Locking cannot tell if someone else is using the device.
  - 6. Locking cannot be better than the platform's memory clearing.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/private-vault/relock.ts`.
- **Dependencies:** ENC-1052
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[x]` DONE in `packages/core/src/private-vault/relock.ts`: `RELOCK_LIMITS` and `relockLimits`. The screen that renders the list is not built.
- **Arabic and RTL:** The limits text is Arabic.
