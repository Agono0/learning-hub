# 27.51 When the platform key store changes

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

The operating system can invalidate a key without asking. These entries say what the vault does when that happens.

### ENC-500 What counts as a key store change

- **Parent / sub-features:** children ENC-501 (detection), ENC-502 (recovery), ENC-503 (notice), ENC-509 (limits)
- **What it does:** The vault treats a set of platform events as a key store change and checks its own key on the next start.
- **Rules and edge cases:**
  - 1. The events are: a new biometric enrolment, a biometric removal, a device passcode added, a device passcode removed, a key invalidation reported by the platform, and a restore to a different device.
  - 2. On any of them, the wrapped vault key is expected to be unreadable, and the vault verifies rather than assumes.
  - 3. A change that leaves the key readable, such as adding a second fingerprint on a platform that keeps the key, is logged and no recovery is needed.
  - 4. The vault records the event kind it observed, so the notice can name it.
  - 5. The event list is one constant, and a test asserts each has a notice line and a recovery path.
  - 6. The vault never treats an app update as a key store change, because that would produce false recoveries.
  - 7. The check runs before the unlock screen is drawn, so the person never sees a PIN pad that cannot work.
- **Data:** a last observed key store event per device.
- **API and events:** none.
- **UI:** The notice naming the event kind.
- **Repo placement:** `packages/core/src/vault/keystore-events.ts` (new).
- **Dependencies:** ENC-110, ENC-441, ENC-502.
- **Acceptance:**
  - [ ] The six events are listed.
  - [ ] The key is verified, not assumed.
  - [ ] A readable key is logged and needs no recovery.
  - [ ] The event kind is recorded.
  - [ ] Each event has a notice and a path, tested.
  - [ ] App updates are excluded.
  - [ ] The check runs before the unlock screen.
- **Test plan:** a fixture test per event, a false positive test for an app update.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no key store event handling exists: `packages/core/src/vault/keystore-events.ts` is absent and a grep for keystore or key-store over apps/web/src and packages/core/src returns nothing. The nearest existing code is `packages/core/src/platform-passkeys/index.ts`, which handles ceremony outcomes (`ceremonyInterrupted` line 81, `ceremonyResumeAllowed` line 85) and has no invalidation event.
- **Arabic and RTL:** The notice names the event in Arabic and keeps any platform term in Latin characters.

### ENC-501 Detecting the change without breaking the vault

- **Parent / sub-features:** parent ENC-500
- **What it does:** Detection reads the wrapped key once and never writes, so a failed read cannot damage what is left.
- **Rules and edge cases:**
  - 1. The detection attempts a read of the wrapped key and stops at the first error, without retrying more than twice.
  - 2. It never writes, rotates, or deletes a key entry during detection.
  - 3. It runs on a background thread so a slow platform store does not freeze the start.
  - 4. It has a 3 second timeout, after which the vault treats the state as unknown and offers both paths rather than guessing.
  - 5. The result is one of three: readable, unreadable, or unknown, and each has a stated next step.
  - 6. A readable result also verifies the key against the stored check value, so a key that reads but does not match is unreadable.
  - 7. The detection never reports the platform's error text to the person, only the three states.
- **Data:** a detection result with the state and the duration.
- **API and events:** none.
- **UI:** The three states.
- **Repo placement:** `packages/core/src/vault/keystore-events.ts` (new).
- **Dependencies:** ENC-500, ENC-451, ENC-441.
- **Acceptance:**
  - [ ] At most two retries.
  - [ ] No write during detection.
  - [ ] It runs off the main thread.
  - [ ] The 3 second timeout leads to unknown.
  - [ ] The three states have stated steps.
  - [ ] The check value is verified on a read.
  - [ ] No platform error text is shown.
- **Test plan:** a detection test per state, a timeout test, a check value mismatch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/core/src/vault/keystore-events.ts` is absent, so there is no read path and nothing yet to break.
- **Arabic and RTL:** The three state labels are short Arabic phrases.

### ENC-502 Recovering after an invalidation

- **Parent / sub-features:** parent ENC-500; children ENC-110
- **What it does:** An unreadable key leads to a fresh ceremony and a resync, and the person is told what happened to the old key.
- **Rules and edge cases:**
  - 1. The recovery path is: verify identity with the account, run a new ceremony for this device, fetch content from the service, and delete the old wrapped entry.
  - 2. The old local store is deleted only after the new ceremony succeeds, so a failed recovery leaves the ciphertext in place.
  - 3. The old wrapped entry is deleted after the new one is written, and a test asserts no orphan entry remains.
  - 4. The person is told in one sentence that the device key was replaced because the platform key changed, and that content comes from the service.
  - 5. Unsent writes are offered for recovery before the old store is deleted (ENC-372), because they exist nowhere else.
  - 6. A person who cannot complete the identity step gets a path to support with no key material involved (ENC-150).
  - 7. The recovery records an event with the old and new device key ids, and no key material.
- **Data:** a recovery record with the two key ids.
- **API and events:** the ceremony and the device key rotation.
- **UI:** The one sentence and the unsent writes offer.
- **Repo placement:** `packages/core/src/vault/keystore-recovery.ts` (new).
- **Dependencies:** ENC-110, ENC-372, ENC-500.
- **Acceptance:**
  - [ ] The four steps run in order.
  - [ ] The old store is deleted after success only.
  - [ ] No orphan entry remains, tested.
  - [ ] The one sentence is shown.
  - [ ] Unsent writes are offered first.
  - [ ] The support path exists without keys.
  - [ ] The record has two ids and no key material.
- **Test plan:** a recovery test per failure point, an orphan entry test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/core/src/vault/keystore-recovery.ts` is absent and no code runs a fresh ceremony after an unreadable key.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-503 Telling the person what changed

- **Parent / sub-features:** parent ENC-500
- **What it does:** The notice names the platform event in plain words and the one thing the person must do, and it never reads as an alarm.
- **Rules and edge cases:**
  - 1. The notice names the event, such as a new fingerprint was added on this device.
  - 2. It says the vault needs to set up again on this device, and that content is not lost.
  - 3. It offers one action: set up again, which starts the ceremony.
  - 4. It never says the vault was compromised, because a key invalidation is a platform action and usually the person's own.
  - 5. It never asks for the old PIN, because the old key is gone and the PIN alone cannot help.
  - 6. The notice is the same shape for every event, with one line changed, so support can describe it once.
  - 7. The notice appears once per event and not again on every start.
- **Data:** a notice record per event.
- **API and events:** none.
- **UI:** The notice with the one action.
- **Repo placement:** `apps/web/src/components/vault/keystore-notice.tsx` (new).
- **Dependencies:** ENC-500, ENC-502, ENC-421.
- **Acceptance:**
  - [ ] The event is named in plain words.
  - [ ] No content loss is stated.
  - [ ] One action starts the ceremony.
  - [ ] No compromise wording.
  - [ ] The old PIN is never asked.
  - [ ] The shape is shared across events.
  - [ ] It appears once per event.
- **Test plan:** a copy test per event, a once only test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/` is not a directory, so there is no notice component.
- **Arabic and RTL:** The notice is Arabic and the platform term stays in Latin characters where it has no Arabic equivalent.

### ENC-504 A key store change on a shared device

- **Parent / sub-features:** parent ENC-500; children ENC-444
- **What it does:** One account's key invalidation does not touch another account's vault on the same device.
- **Rules and edge cases:**
  - 1. Each account has its own wrapped entry, so an invalidation that affects one entry is detected per account.
  - 2. A platform event that clears the whole store affects every account, and each account gets its own notice on its own next start.
  - 3. The recovery for one account runs its own ceremony and does not touch the others' entries.
  - 4. The other accounts stay unlocked if they were unlocked, because their keys are in memory, and the vault says so.
  - 5. A person who has three accounts sees three notices at most, one per account, and not one per event.
  - 6. The delete of an old entry is per account, and a test asserts the other entries remain.
  - 7. Nothing in the recovery writes to another account's namespace.
- **Data:** per account entries and per account recovery records.
- **API and events:** none.
- **UI:** The per account notice.
- **Repo placement:** `packages/core/src/vault/keystore-recovery.ts` (new).
- **Dependencies:** ENC-444, ENC-441, ENC-502.
- **Acceptance:**
  - [ ] Detection is per account.
  - [ ] A whole store clear notifies each account once.
  - [ ] Recovery touches one account.
  - [ ] Unlocked accounts stay unlocked and it is stated.
  - [ ] At most one notice per account.
  - [ ] The delete is per account, tested.
  - [ ] No cross namespace write.
- **Test plan:** a three account fixture test, a whole store clear test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no per-account key isolation code on a shared device, and no invalidation to isolate.
- **Arabic and RTL:** The notice names the account as stored and the event in Arabic.

### ENC-505 When the platform reports nothing

- **Parent / sub-features:** parent ENC-500
- **What it does:** A platform that reports no key invalidation is named in the limits, and the vault does not pretend to detect what it cannot.
- **Rules and edge cases:**
  - 1. On a platform without an invalidation signal, the vault relies on the read failing, which is the fallback and is stated.
  - 2. The limits name the platforms and say the detection is by read failure rather than by an event.
  - 3. The fallback still runs before the unlock screen, so the person is not shown a PIN pad that cannot work.
  - 4. The fallback cannot say which event happened, and the notice says the key is unavailable rather than naming a cause.
  - 5. The settings text says which platforms give a cause and which do not.
  - 6. The fallback path is tested on a simulated store that fails every read.
  - 7. The vault never guesses an event kind to make a notice read better.
- **Data:** a platform capability flag.
- **API and events:** none.
- **UI:** The settings text and the unavailable notice.
- **Repo placement:** `packages/core/src/vault/keystore-events.ts` (new).
- **Dependencies:** ENC-500, ENC-501, ENC-503.
- **Acceptance:**
  - [ ] The fallback is read failure.
  - [ ] The platforms are named in the limits.
  - [ ] The fallback runs before the unlock screen.
  - [ ] No cause is claimed without a signal.
  - [ ] The settings text names the difference.
  - [ ] The simulated failure test exists.
  - [ ] No event kind is guessed.
- **Test plan:** a simulated failing store test, a copy review of the limits.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code reads a platform invalidation signal and none states what a silent platform means.
- **Arabic and RTL:** The unavailable notice is one Arabic sentence.

### ENC-506 A passcode removed from the device

- **Parent / sub-features:** parent ENC-500
- **What it does:** Removing the device passcode is treated as a key store change, and the vault says why in one line.
- **Rules and edge cases:**
  - 1. The vault detects the passcode removal through the same read failure, and the notice names it when the platform reports it.
  - 2. The notice says the device no longer has a passcode, so the key store was cleared, in one line.
  - 3. The recovery path is the same as any invalidation, and it does not ask the person to set a passcode first, because the platform may not allow it in the flow.
  - 4. After recovery, the vault warns that without a device passcode the protection is weaker, and it does not block.
  - 5. The warning is one line and appears once per session, not on every item.
  - 6. The vault never refuses to run without a device passcode, because a person may have a reason.
  - 7. The event is recorded with the kind and no further detail.
- **Data:** a device passcode state flag from the platform.
- **API and events:** none.
- **UI:** The one line notice and the once per session warning.
- **Repo placement:** `packages/core/src/vault/keystore-events.ts` (new).
- **Dependencies:** ENC-500, ENC-503, ENC-502.
- **Acceptance:**
  - [ ] The removal is detected.
  - [ ] The one line notice exists.
  - [ ] Recovery does not require a passcode first.
  - [ ] The weaker protection warning appears.
  - [ ] The warning is once per session.
  - [ ] No refusal to run without a passcode.
  - [ ] The event records the kind only.
- **Test plan:** a removal fixture test, a warning frequency test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `platform-passkeys` has no passcode or device-credential path. Its device-side rules are security-key rules (`securityKeyEnrollmentAllowed` line 65, `keyRevocationNeedsSecondFactor` line 70, `SECURITY_KEY_MAX_ATTEMPTS` line 56).
- **Arabic and RTL:** Both lines are single Arabic sentences.

### ENC-507 A new biometric enrolled by someone else

- **Parent / sub-features:** parent ENC-500
- **What it does:** A new enrolment the person did not make is the case where the key change matters most, and the product treats it as a security event.
- **Rules and edge cases:**
  - 1. The notice names the enrolment and offers the recovery, and it also offers to remove the device from the account.
  - 2. The person is told that anyone whose fingerprint or face is now enrolled can unlock the device, in one sentence, without alarm wording.
  - 3. The recovery does not by itself remove the new enrolment, because that is a device settings action.
  - 4. The event is recorded as a security notice class, so it is sent even when other notices are off (ENC-406).
  - 5. The account's other devices get a notice too, so a person notices from a device they trust.
  - 6. The vault never claims to know who enrolled the biometric, and the notice says a new enrolment was detected.
  - 7. The recovery and the removal of the device are both one action, and the person can do either.
- **Data:** an enrolment event record with the kind.
- **API and events:** the security notice path.
- **UI:** The notice with two actions.
- **Repo placement:** `packages/core/src/vault/keystore-events.ts` (new).
- **Dependencies:** ENC-500, ENC-406, ENC-394.
- **Acceptance:**
  - [ ] The notice offers recovery and device removal.
  - [ ] The one sentence about who can unlock is present.
  - [ ] Recovery does not change device settings.
  - [ ] The security notice class applies.
  - [ ] Other devices are notified.
  - [ ] No claim about who enrolled.
  - [ ] Both actions are single actions.
- **Test plan:** a notice test with other notices off, a two action test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code distinguishes an enrolment the device owner made from one someone else made, and no vault path is classified as a security event.
- **Arabic and RTL:** Both actions are short Arabic phrases and the sentence is separate.

### ENC-508 After a recovery, what the person has

- **Parent / sub-features:** parent ENC-502
- **What it does:** A recovered device is a new device key with the same content, and the product says exactly what changed.
- **Rules and edge cases:**
  - 1. The device appears in the device list with a new enrolment time, and the old entry is gone rather than duplicated.
  - 2. Content is complete after the resync, and the recovery summary gives the item count fetched.
  - 3. The version history is intact, because it comes from the service (ENC-380).
  - 4. Unsent writes that could not be recovered are listed with their count, and the person is told they never left the device.
  - 5. The old device key id appears in the audit row, so a reviewer can see the replacement.
  - 6. The person's PIN is unchanged, because the PIN wraps the vault key and the vault key is unchanged.
  - 7. The summary is one screen with four lines: device, content, history, and unsent writes.
- **Data:** a recovery summary record.
- **API and events:** the audit row with both key ids.
- **UI:** The one screen summary.
- **Repo placement:** `apps/web/src/components/vault/recovery-summary.tsx` (new).
- **Dependencies:** ENC-502, ENC-380, ENC-372.
- **Acceptance:**
  - [ ] The device entry is replaced, not duplicated.
  - [ ] The item count is given.
  - [ ] History is intact.
  - [ ] Unsent writes are listed with a count.
  - [ ] The old key id is in the audit row.
  - [ ] The PIN is unchanged.
  - [ ] The summary has four lines.
- **Test plan:** a recovery summary test, a duplicate entry test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-store-change.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no recovery summary component or function. The closest code is `packages/core/src/private-vault/recovery-key.ts`, which defines the recovery key format (`RECOVERY_KEY_BYTES` line 12, `encodeCrockford` line 28, `decodeCrockford` line 46) and says nothing about what a device keeps after a recovery.
- **Arabic and RTL:** The four lines are Arabic with counts in Arabic digits.

### ENC-509 What key store recovery cannot promise

- **Parent / sub-features:** parent ENC-500
- **What it does:** The limits are stated, because a recovery is where people assume the vault protects them from a device they no longer control.
- **Rules and edge cases:**
  - 1. A recovery cannot make an old device unreadable if it is still unlocked and in someone else's hands, and only removal and rotation change that (ENC-330).
  - 2. It cannot recover unsent writes that existed only in the deleted store, and the count is the most the product can say.
  - 3. It cannot detect an enrolment the platform does not report, and those platforms are named in the limits.
  - 4. It cannot restore a vault whose only device and recovery route are gone.
  - 5. It cannot prove who caused the key change, and the notice never claims to.
  - 6. It cannot keep a person signed in through a recovery, so the next unlock is required.
  - 7. Nothing here weakens encryption, and a conflict between a smoother recovery and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the recovery help.
- **Repo placement:** `packages/core/src/vault/keystore-recovery.ts` (new).
- **Dependencies:** ENC-500, ENC-502, ENC-508.
- **Acceptance:**
  - [ ] The old device limit is stated.
  - [ ] The unsent writes limit is stated.
  - [ ] The unreported platform limit is stated.
  - [ ] The lost everything limit is stated.
  - [ ] The no attribution rule is stated.
  - [ ] The re unlock rule is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a recovery help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
