# 27.56 A device with no secure storage

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Some devices have no key store worth the name. These entries say what the vault does there, what protection is lost, and why it still runs.

### ENC-550 When the platform has no usable key store

- **Parent / sub-features:** children ENC-551 (wrapping), ENC-552 (warning), ENC-559 (limits)
- **What it does:** The vault still works on a device without a key store, and the protection is the PIN alone, stated before the person enrols.
- **Rules and edge cases:**
  - 1. The client checks for a key store at first run and records one of three results: present, present but weak, absent.
  - 2. Present but weak covers a store that exists but cannot be attested, such as a software keystore on an old platform build.
  - 3. Absent means the vault key is wrapped with the PIN only, using the same derivation as the recovery route (ENC-070).
  - 4. The check is one function with a stated result type, and every other part of the vault reads the result rather than probing the platform itself.
  - 5. A device whose key store stops working after enrolment is handled as a key store change (ENC-500).
  - 6. The result is stored per device and re-checked after a platform upgrade, because an upgrade can add a store.
  - 7. A test covers all three results with a simulated platform.
- **Data:** the key store result per device.
- **API and events:** none.
- **UI:** The result shown in the device settings.
- **Repo placement:** `packages/core/src/vault/keystore-capability.ts` (new).
- **Dependencies:** ENC-110, ENC-070, ENC-500.
- **Acceptance:**
  - [ ] Three results are defined.
  - [ ] Weak covers an unattestable store.
  - [ ] Absent uses PIN only wrapping.
  - [ ] One function decides and others read it.
  - [ ] A later failure routes to ENC-500.
  - [ ] The result is re-checked after an upgrade.
  - [ ] The three result test exists.
- **Test plan:** a simulated platform test per result, an upgrade re-check test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no capability check exists: `packages/core/src/vault/keystore-capability.ts` is absent, and nothing in `packages/core/src/vault/` (23 modules) or `packages/core/src/private-vault/` (13 modules) asks what the platform can store.
- **Arabic and RTL:** The three result labels are short Arabic phrases.

### ENC-551 Wrapping with the PIN only

- **Parent / sub-features:** parent ENC-550
- **What it does:** Without a key store, the wrapped key is protected by the PIN derivation, and the derivation cost is raised to compensate.
- **Rules and edge cases:**
  - 1. The key is wrapped with a key derived from the PIN at 600,000 iterations, the same as the recovery route (ENC-070).
  - 2. The wrapped key is stored in the app's private files, not in a store the platform can back up to a cloud the person did not choose.
  - 3. The wrap records which route produced it, so a later device with a key store does not silently rewrap.
  - 4. A device that gains a key store can rewrap on the next unlock, and the rewrap is recorded with both route names.
  - 5. The PIN policy on such a device is longer than the default, with a minimum of eight characters, because the PIN is the only secret.
  - 6. A test asserts that the derivation count is 600,000 and that the route name is stored.
  - 7. The PIN never leaves the device, and the derivation runs locally.
- **Data:** the wrap route and the iteration count.
- **API and events:** none.
- **UI:** The longer PIN requirement.
- **Repo placement:** `packages/core/src/vault/pin-wrap.ts` (new).
- **Dependencies:** ENC-070, ENC-550, ENC-552.
- **Acceptance:**
  - [ ] 600,000 iterations.
  - [ ] The file is private and not cloud backed up by default.
  - [ ] The route is recorded.
  - [ ] Rewrap on gain is possible and recorded.
  - [ ] The eight character minimum applies.
  - [ ] The count and route test exists.
  - [ ] The PIN stays local.
- **Test plan:** a derivation test, a rewrap test, a PIN policy test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/focus-lock/pin.ts` sets `PIN_PBKDF2_ITERATIONS = 600_000` (line 32) for PBKDF2-HMAC-SHA256 (header, line 9), which this route can reuse. No vault PIN wrap exists: `packages/core/src/vault/pin-wrap.ts` is absent.
- **Arabic and RTL:** The PIN requirement text is Arabic.

### ENC-552 What the person is told before enrolling

- **Parent / sub-features:** parent ENC-550
- **What it does:** The warning is shown before the vault is set up, names what is weaker, and offers the choice to stop.
- **Rules and edge cases:**
  - 1. The screen names the device as one without a hardware key store, in one sentence.
  - 2. It says the PIN is the only protection and that a weak PIN is the main risk.
  - 3. It says the vault still encrypts content and still syncs, so the person knows the feature works.
  - 4. It offers two actions: continue, or use the vault on another device.
  - 5. Continuing is recorded on the device record with the time, so a later review can see the person was warned.
  - 6. The warning appears once per device and is available in the settings afterwards.
  - 7. A test asserts that the continue action is not available before the warning has been shown.
- **Data:** the warning acknowledgement.
- **API and events:** none.
- **UI:** The warning screen with two actions.
- **Repo placement:** `apps/web/src/components/vault/weak-device-warning.tsx` (new).
- **Dependencies:** ENC-550, ENC-551, ENC-559.
- **Acceptance:**
  - [ ] The device is named in one sentence.
  - [ ] The PIN only point is stated.
  - [ ] The still encrypts point is stated.
  - [ ] Two actions are offered.
  - [ ] The acknowledgement is recorded.
  - [ ] It appears once and stays in settings.
  - [ ] The gate test exists.
- **Test plan:** a gate test, a copy test, an acknowledgement record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/` is not a directory.
- **Arabic and RTL:** The screen is Arabic with one sentence per statement.

### ENC-553 A weak device in a workspace that requires a key store

- **Parent / sub-features:** parent ENC-550; children PRM-100
- **What it does:** A workspace policy can refuse weak devices, and then the person can read but not decrypt on that device.
- **Rules and edge cases:**
  - 1. The policy has two settings: allow weak devices, or require a key store.
  - 2. Under the requirement, a weak device can sign in and see the workspace but cannot unlock the vault.
  - 3. The refusal names the policy class and offers the device list, so the person can find a supported device.
  - 4. An existing device that was enrolled before the policy is not locked out immediately, and the person is warned with a date after which it will be.
  - 5. The warning period is 30 days and the date is shown on the device record.
  - 6. A test asserts that a weak device cannot unlock under the requirement and can still read non vault content.
  - 7. The policy change is recorded with the count of devices it affects.
- **Data:** the policy setting and the affected device count.
- **API and events:** the policy change event.
- **UI:** The refusal and the warning with a date.
- **Repo placement:** `packages/core/src/vault/keystore-capability.ts` (new).
- **Dependencies:** PRM-100, ENC-550, ENC-552.
- **Acceptance:**
  - [ ] Two policy settings exist.
  - [ ] A weak device can sign in but not unlock.
  - [ ] The refusal names the class and links the device list.
  - [ ] Existing devices get a warning, not an immediate lock.
  - [ ] The 30 day period and date are shown.
  - [ ] The refusal and read test exists.
  - [ ] The policy change records the affected count.
- **Test plan:** a policy test, a grace period test, a copy test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no workspace policy names device capability.
- **Arabic and RTL:** The refusal is one Arabic sentence with the date in Arabic digits.

### ENC-554 A device whose key store works but cannot attest

- **Parent / sub-features:** parent ENC-550
- **What it does:** An unattestable store is treated as weak rather than trusted, and the vault does not claim hardware backing it cannot verify.
- **Rules and edge cases:**
  - 1. The client records the store as weak when the platform returns no attestation it can verify.
  - 2. The vault never shows a hardware backed claim for such a device, in the settings or in the help.
  - 3. The wrapping uses the store, because it is still better than a file, and the record says store without attestation.
  - 4. A device that gains attestation after an upgrade is re-checked and the record is updated.
  - 5. The limits state that an unattestable store may be software only and that the product cannot tell.
  - 6. A test asserts that no UI string contains a hardware claim for a weak device.
  - 7. The device list shows the three states: hardware, store without attestation, none.
- **Data:** the attestation state.
- **API and events:** none.
- **UI:** The three device states.
- **Repo placement:** `packages/core/src/vault/keystore-capability.ts` (new).
- **Dependencies:** ENC-550, ENC-552, ENC-559.
- **Acceptance:**
  - [ ] No attestation means weak.
  - [ ] No hardware claim is shown.
  - [ ] The store is still used and recorded.
  - [ ] An upgrade can raise the state.
  - [ ] The limits state the software only risk.
  - [ ] The string scan test exists.
  - [ ] The three device states are shown.
- **Test plan:** an attestation test, a string scan test, an upgrade test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a grep for attest over apps/web/src, packages/core/src and packages/db/src returns nothing, so no attestation is read and none is claimed.
- **Arabic and RTL:** The three state labels are short Arabic phrases.

### ENC-555 A shared or borrowed device

- **Parent / sub-features:** parent ENC-550; children ENC-140
- **What it does:** On a device the person does not own, the vault warns that the PIN alone protects nothing against the next person who holds it.
- **Rules and edge cases:**
  - 1. The warning is the same screen as ENC-552 with one extra line about a borrowed device.
  - 2. The vault offers a session only mode, where the person unlocks and the vault locks when the tab or app closes.
  - 3. Session only mode never writes a wrapped key to the device at all, so nothing survives a restart.
  - 4. In session only mode the person must re-enter the PIN after every restart, and the app says so.
  - 5. A kiosk configuration is a separate rule set (ENC-140), and this entry does not change it.
  - 6. A test asserts that session only mode writes no wrap file.
  - 7. The mode is a per device choice and is not synced to other devices.
- **Data:** the session only flag per device.
- **API and events:** none.
- **UI:** The extra line and the mode switch.
- **Repo placement:** `packages/core/src/vault/keystore-capability.ts` (new).
- **Dependencies:** ENC-140, ENC-550, ENC-551.
- **Acceptance:**
  - [ ] The extra line exists.
  - [ ] Session only mode is offered.
  - [ ] It writes no wrapped key.
  - [ ] The PIN is required after a restart.
  - [ ] Kiosk rules stay separate.
  - [ ] The no wrap file test exists.
  - [ ] The flag is per device.
- **Test plan:** a session only test, a restart test, a flag scope test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists.
- **Arabic and RTL:** The extra line is one Arabic sentence.

### ENC-556 Performance on an old device

- **Parent / sub-features:** parent ENC-550; children ENC-370
- **What it does:** The higher PIN derivation cost is measured on old hardware, and the app states the unlock time rather than hiding it.
- **Rules and edge cases:**
  - 1. The unlock target is under 3 seconds on the oldest supported device, measured on that device.
  - 2. When the derivation takes longer than 3 seconds, the app shows a progress line rather than a frozen screen.
  - 3. The app never lowers the iteration count to meet the target, and the target is met by the platform or missed honestly.
  - 4. The measured time is recorded on the device record, without the PIN.
  - 5. The help states the expected unlock time range for a weak device.
  - 6. A test asserts that the iteration count is a constant and not a function of device speed.
  - 7. A device that misses the target by more than double is listed in the support notes as slow, not blocked.
- **Data:** the measured unlock time per device.
- **API and events:** none.
- **UI:** The progress line.
- **Repo placement:** `packages/core/src/vault/pin-wrap.ts` (new).
- **Dependencies:** ENC-370, ENC-551, ENC-559.
- **Acceptance:**
  - [ ] The 3 second target is stated.
  - [ ] A progress line appears when it is exceeded.
  - [ ] The count is never lowered.
  - [ ] The measured time is recorded.
  - [ ] The help states the range.
  - [ ] The constant count test exists.
  - [ ] Slow devices are noted, not blocked.
- **Test plan:** a timing test on the oldest device, a constant count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no PIN-wrap module and no measured unlock time anywhere.
- **Arabic and RTL:** The progress line is a short Arabic phrase.

### ENC-557 Moving to a device with a key store

- **Parent / sub-features:** parent ENC-550; children ENC-531
- **What it does:** The person can move to a better device without a rotation, and the old device's wrap is removed when the move completes.
- **Rules and edge cases:**
  - 1. The move is a new enrolment on the new device, not a rotation, because the workspace key does not change.
  - 2. The old device's wrap is deleted when the person chooses to remove it, and the removal is recorded.
  - 3. The old device can keep access until it is removed, and the person is shown both devices in the device list.
  - 4. A move does not change the epoch, so old content stays readable on both devices until one is removed.
  - 5. A test asserts that a move leaves the epoch unchanged and the item set readable.
  - 6. The person is told that the old device still holds the key until it is removed, in one sentence.
  - 7. The new device's wrap route is recorded as hardware or store without attestation.
- **Data:** the device records.
- **API and events:** the device removal event.
- **UI:** The device list and the one sentence.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-531, ENC-550, ENC-240.
- **Acceptance:**
  - [ ] A move is an enrolment, not a rotation.
  - [ ] The old wrap is deleted on request and recorded.
  - [ ] Both devices appear in the list.
  - [ ] The epoch is unchanged.
  - [ ] The unchanged epoch test exists.
  - [ ] The one sentence is shown.
  - [ ] The new route is recorded.
- **Test plan:** a move test, an epoch check test, a device list test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/device-move.ts`, `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/core/src/vault/device-move.ts` is absent.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-558 The device record

- **Parent / sub-features:** parent ENC-550
- **What it does:** Each device record states its capability, its wrap route, its last unlock time, and nothing that could help an attacker.
- **Rules and edge cases:**
  - 1. The record holds the device name, the platform, the capability state, the wrap route, the last unlock time, and the session only flag.
  - 2. It holds no key material, no key fingerprint, and no PIN derived value.
  - 3. The last unlock time is stored in coarse form, to the hour, so it cannot be used to watch a person's routine.
  - 4. The record is readable by the person and by a workspace admin for a managed device, and by no one else.
  - 5. A record is deleted when the device is removed, and the deletion is recorded.
  - 6. A test asserts that the record contains no field from the key material set.
  - 7. The record's fields are one list in code, so adding a field is a visible change.
- **Data:** the device record.
- **API and events:** none.
- **UI:** The device record view.
- **Repo placement:** `packages/core/src/vault/device-record.ts` (new).
- **Dependencies:** ENC-550, ENC-240, ENC-470.
- **Acceptance:**
  - [ ] The seven fields are listed.
  - [ ] No key material or fingerprint.
  - [ ] The last unlock is stored to the hour.
  - [ ] Visibility is person and managed admin only.
  - [ ] Removal deletes the record.
  - [ ] The field set test exists.
  - [ ] The field list is one constant.
- **Test plan:** a field set test, a visibility test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/weak-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/db/src/schema.ts` has no device-key table.
- **Arabic and RTL:** The record labels are Arabic and times use Arabic digits.

### ENC-559 What a device without a key store cannot promise

- **Parent / sub-features:** parent ENC-550
- **What it does:** The limits are stated, because the vault looks the same on every device and is not.
- **Rules and edge cases:**
  - 1. It cannot protect against an attacker who has the device and guesses the PIN, beyond the derivation cost.
  - 2. It cannot attest that the device is not compromised, and it never claims to.
  - 3. It cannot detect a modified app build on a weak platform as reliably as on a platform with attestation.
  - 4. It cannot prevent a cloud backup of the app's private files if the person enables one, and the help says so.
  - 5. It cannot make a short PIN safe, which is why the minimum is longer on such a device.
  - 6. It cannot match the unlock speed of a hardware backed device without lowering the derivation cost, which it does not do.
  - 7. Nothing here weakens encryption, and a conflict between a faster setup and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault help.
- **Repo placement:** `packages/core/src/vault/keystore-capability.ts` (new).
- **Dependencies:** ENC-550, ENC-551, ENC-552.
- **Acceptance:**
  - [ ] The PIN guessing limit is stated.
  - [ ] The no attestation limit is stated.
  - [ ] The modified build limit is stated.
  - [ ] The cloud backup limit is stated.
  - [ ] The short PIN limit is stated.
  - [ ] The speed limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
