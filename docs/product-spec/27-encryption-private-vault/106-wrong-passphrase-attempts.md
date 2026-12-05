# 27.106 Wrong passphrase attempts

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A passphrase can be guessed by hand or by a program. These entries say how failed tries are counted and what the vault does.

### ENC-1044 Failed tries slow down

- **Parent / sub-features:** children ENC-1045, ENC-1046, ENC-1047, ENC-1051
- **What it does:** Each wrong passphrase raises the wait before the next try, and the wait is kept on the device.
- **Rules and edge cases:**
  - 1. The first three wrong tries have no wait, and the fourth waits 5 seconds, our numbers.
  - 2. Each later wrong try doubles the wait up to 15 minutes.
  - 3. A test asserts that the wait doubles and stops at 15 minutes.
  - 4. The wait is shown as a countdown and the field is disabled.
  - 5. The counter is stored on the device and survives a restart.
  - 6. A right passphrase resets the counter.
  - 7. The limits say that a person with a copy of the vault can guess without the device counter.
- **Data:** a counter and a next allowed time in device storage.
- **API and events:** unlock failed event with the count and no input.
- **UI:** The countdown, and the schedule at `/settings/vault-attempts`.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-560, ENC-1045, ENC-1046, ENC-1047, ENC-1051
- **Acceptance:**
  - [x] The first three tries are free.
  - [x] The wait doubles to 15 minutes.
  - [x] The doubling test exists.
  - [x] The field is disabled in the wait.
  - [x] The counter survives restart.
  - [x] Success resets it.
  - [x] The copy limit is stated.
- **Test plan:** a wait test, a restart test, a copy review.
- **Sources:** our design.
- **Baseline:** AS-BUILT. The rules are in `packages/core/src/private-vault/unlock-attempts.ts` (shipped on main with #347), which holds `FREE_TRIES` three, `waitAfterWrong`, `gateAttempt`, `remainingWaitMs`, `recordWrong`, `recordSuccess` and `initialAttemptState`. The unlock screen at `/private-vault`, with its controller in `apps/web/src/lib/private-vault-controller.ts`, was built on this lane's `impl/l5-ui-1` (aadbeff3): it calls them, shows the wait with `waitParts` and disables the field while it runs.
- **Arabic and RTL:** The countdown is Arabic and shows digits in the app locale.

### ENC-1045 Changing the clock does not skip the wait

- **Parent / sub-features:** parent ENC-1044
- **What it does:** The wait uses a monotonic timer, and a clock change cannot shorten it.
- **Rules and edge cases:**
  - 1. The next allowed time is measured from a monotonic reading plus the boot id.
  - 2. A reboot keeps the wait using the saved remainder.
  - 3. A test asserts that setting the clock forward does not reduce the wait.
  - 4. If the boot id is unknown, the full wait applies.
  - 5. The wait is never longer than 15 minutes because of a clock change.
  - 6. The limits say that a rooted device can edit the counter.
- **Data:** the monotonic mark and boot id.
- **API and events:** none.
- **UI:** The countdown.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044
- **Acceptance:**
  - [ ] A monotonic timer is used.
  - [ ] Reboots keep the remainder.
  - [ ] The clock test exists.
  - [ ] Unknown boots take the full wait.
  - [ ] The cap holds.
  - [ ] The root limit is stated.
- **Test plan:** a clock test, a reboot test, a copy review.
- **Sources:** our design.
- **Baseline:** AS-BUILT: `remainingWaitMs` reads a monotonic mark with the boot id, a different boot id applies the full wait for the current count, and the result is capped at fifteen minutes; the controller never passes the wall clock to the gate. The rooted-device limit is stated on the vault screen.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1046 Many failures wipe the device copy

- **Parent / sub-features:** parent ENC-1044
- **What it does:** After 15 wrong tries, an option the person chose beforehand erases the local copy of the vault, and the server copy is kept.
- **Rules and edge cases:**
  - 1. The option is off by default and the person turns it on with the passphrase.
  - 2. The wipe removes the local keys and the local ciphertext.
  - 3. A test asserts that the wipe leaves the server copy.
  - 4. The person is told the count before the wipe in the screen at tries 10 to 14.
  - 5. The wipe is logged on the device with the time only.
  - 6. A restore needs the passphrase on a new sign in.
  - 7. The limits say that a child pressing keys can cause the wipe.
- **Data:** the wipe option in the settings.
- **API and events:** local wipe event.
- **UI:** The option and the warning.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044, ENC-1045
- **Acceptance:**
  - [ ] The option is off by default.
  - [ ] The wipe is local.
  - [ ] The server test exists.
  - [ ] The warning is shown.
  - [ ] The log has the time.
  - [ ] Restore needs the passphrase.
  - [ ] The accident limit is stated.
- **Test plan:** a wipe test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` PARTIAL. `recordWrong` in `packages/core/src/private-vault/unlock-attempts.ts` already returned a wipe flag at `WIPE_THRESHOLD` with a `wipeEnabled` option. Added in #983: `WIPE_NOTICE_FROM` and `wipeNotice` (the notice at 10 to 14 tries) and `wipeResult` (what the wipe removes and keeps). Missing: the screen copy at tries 10 to 14 and the restore path after a wipe.
- **Arabic and RTL:** The warning is Arabic.

### ENC-1047 Biometric tries are counted apart

- **Parent / sub-features:** parent ENC-1044
- **What it does:** A failed fingerprint or face is counted on its own and falls back to the passphrase after three tries.
- **Rules and edge cases:**
  - 1. Three failed biometric tries disable biometrics until the passphrase is entered.
  - 2. A biometric failure does not count as a wrong passphrase.
  - 3. A test asserts that three failures end biometric use.
  - 4. The passphrase entry that follows resets the biometric count.
  - 5. A changed enrolled set of faces or prints disables biometrics until the passphrase is entered.
  - 6. The limits say that the platform decides who the biometric matches.
- **Data:** a biometric counter.
- **API and events:** biometric disabled event.
- **UI:** The fallback prompt.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044
- **Acceptance:**
  - [ ] Biometric tries are separate.
  - [ ] Three failures disable them.
  - [ ] The test exists.
  - [ ] The passphrase resets the count.
  - [ ] A changed set disables them.
  - [ ] The platform limit is stated.
- **Test plan:** a count test, a set test, a copy review.
- **Sources:** our design.
- **Baseline:** `[x]` DONE in `packages/core/src/private-vault/unlock-attempts.ts`: `BIOMETRIC_MAX_TRIES`, `recordBiometricFailure`, `onBiometricSetChanged`, and the reset inside `recordSuccess`. The limit that the platform decides who the biometric matches is stated in that module's header.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1048 An unlock from a remote request

- **Parent / sub-features:** parent ENC-1044
- **What it does:** A request to unlock from another device or the server is refused, since only the person at the device can unlock.
- **Rules and edge cases:**
  - 1. No server call can unlock a vault.
  - 2. A request over the network that carries a passphrase is refused as invalid.
  - 3. A test asserts that no unlock endpoint exists.
  - 4. The refusal does not say whether the passphrase was right.
  - 5. The log notes a refused remote attempt without the input.
  - 6. The limits say that a person can be tricked into typing the passphrase on a false screen.
- **Data:** none.
- **API and events:** remote unlock refused event.
- **UI:** none, since nothing is shown.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044
- **Acceptance:**
  - [ ] The server cannot unlock.
  - [ ] Network passphrases are refused.
  - [ ] The endpoint test exists.
  - [ ] The refusal is blind.
  - [ ] The log has no input.
  - [ ] The false screen limit is stated.
- **Test plan:** an endpoint test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[x]` DONE for the refusal: `refuseRemoteUnlock` in `packages/core/src/private-vault/unlock-attempts.ts` returns no verdict, and no unlock endpoint exists. `[~]` Partial for rule 5: a refused remote attempt has no dedicated log call yet.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1049 Telling the person about failed tries

- **Parent / sub-features:** parent ENC-1044
- **What it does:** After a success, the person sees how many wrong tries happened since the last success.
- **Rules and edge cases:**
  - 1. The notice shows a count and the time of the last wrong try.
  - 2. The notice never shows the wrong input.
  - 3. A test asserts that the notice has no input text.
  - 4. The notice is shown once and then cleared.
  - 5. A count of zero shows no notice.
  - 6. The limits say that the count cannot tell who tried.
- **Data:** the count since the last success.
- **API and events:** none.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044
- **Acceptance:**
  - [ ] The notice has a count and a time.
  - [ ] No input is shown.
  - [ ] The test exists.
  - [ ] It shows once.
  - [ ] Zero shows nothing.
  - [ ] The who limit is stated.
- **Test plan:** a notice test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[x]` DONE: `recordSuccess` in `packages/core/src/private-vault/unlock-attempts.ts` returns the notice with the count and the time of the last wrong try, and never the input.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1050 A program that guesses on the device

- **Parent / sub-features:** parent ENC-1044
- **What it does:** A program that sends keystrokes to the unlock field meets the same wait, and the unlock call is slow by design.
- **Rules and edge cases:**
  - 1. The unlock call takes about one second of work, our number, on a mid range phone.
  - 2. The wait gate runs before the derivation work.
  - 3. A test asserts that a guess during the wait does no derivation.
  - 4. The field rejects pasted input when a setting forbids it.
  - 5. Input from an automation tool is not trusted as a person's act where the platform gives a signal.
  - 6. The limits say that a program with root can bypass the gate.
- **Data:** none.
- **API and events:** none.
- **UI:** The field.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044
- **Acceptance:**
  - [ ] The call is slow.
  - [ ] The gate runs first.
  - [ ] The test exists.
  - [ ] Paste can be forbidden.
  - [ ] Automation signals are used.
  - [ ] The root limit is stated.
- **Test plan:** a gate test, a timing test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` PARTIAL. Added in #983: `UNLOCK_WORK_MS` and `unlockWork` in `packages/core/src/private-vault/unlock-attempts.ts` (the gate runs before the derivation, a paste is refused when the setting forbids it, automation input is not trusted). Missing: a platform signal that actually identifies automation input.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1051 What this cannot promise

- **Parent / sub-features:** parent ENC-1044
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Failed tries cannot stop a guess against a copy of the vault.
  - 2. Failed tries cannot tell a child from an attacker.
  - 3. Failed tries cannot protect a weak passphrase.
  - 4. Failed tries cannot hold against root access.
  - 5. Failed tries cannot recover a forgotten passphrase.
  - 6. Failed tries cannot tell the person who tried.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/private-vault/unlock-attempts.ts`.
- **Dependencies:** ENC-1044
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
- **Baseline:** `[x]` DONE in `packages/core/src/private-vault/unlock-attempts.ts`: `UNLOCK_ATTEMPT_LIMITS` and `unlockAttemptLimits`. The screen that renders the list is not built.
- **Arabic and RTL:** The limits text is Arabic.
