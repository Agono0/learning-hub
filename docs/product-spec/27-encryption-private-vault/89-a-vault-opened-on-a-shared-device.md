# 27.89 A vault opened on a shared device

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A family laptop or an office machine is not the person's own. These entries say what the vault does when the device is not the person's.

### ENC-880 A shared device is a stated setting

- **Parent / sub-features:** children ENC-881 (setting), ENC-885 (traces), ENC-889 (limits)
- **What it does:** The vault has a shared device setting that shortens the unlock lifetime and turns off the conveniences that leave the vault open.
- **Rules and edge cases:**
  - 1. The setting is per device and off by default, and the sign in screen offers it in one line.
  - 2. With it on, the unlock lifetime is five minutes of no input, which is our number, against the normal longer lifetime (ENC-520).
  - 3. With it on, the remember this device option is off and cannot be turned on.
  - 4. A test asserts that the shared setting shortens the lifetime.
  - 5. The setting is stored on the device and not in the account, since it describes the device.
  - 6. Turning it on locks the vault once, so the shorter lifetime starts from a fresh unlock.
  - 7. The limits say that a shared device setting is a choice a person makes and the product cannot detect a shared device.
- **Data:** the per device setting.
- **API and events:** none.
- **UI:** The setting and the sign in line.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-520, ENC-500, ENC-881.
- **Acceptance:**
  - [ ] The setting is per device and off by default.
  - [ ] The lifetime is five minutes.
  - [ ] Remembering is off and fixed.
  - [ ] The lifetime test exists.
  - [ ] The setting is local.
  - [ ] Turning it on locks once.
  - [ ] The detection limit is stated.
- **Test plan:** a setting test, a lifetime test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` relock settings exist and no shared-device setting does: `RelockSettings` (`packages/core/src/private-vault/relock.ts:14`), `DEFAULT_RELOCK` (20), `IDLE_DEFAULT_MS = 2 * 60_000` (7), `IDLE_MIN_MS` (8), `IDLE_MAX_MS` (9), `BACKGROUND_DEFAULT_MS` (10), `PICKER_HOLD_MS` (11) and `TASK_STEP_LIMIT_MS` (12). There is no shared-device flag in that type.
- **Arabic and RTL:** The setting is Arabic.

### ENC-881 What the shared setting turns off

- **Parent / sub-features:** parent ENC-880
- **What it does:** The setting turns off the clipboard copy of a secret, the quick view, and the browser's password manager prompt where the platform allows it.
- **Rules and edge cases:**
  - 1. Copying a secret is refused with a stated line, and the person can still read it on screen (ENC-700).
  - 2. The quick view, which shows a secret without opening its item, is off.
  - 3. The product marks its password fields so the platform's own manager does not offer to save them, where the platform honors the marker.
  - 4. A test asserts that copy is refused with the setting on.
  - 5. The item list still opens and reads, since the setting restricts conveniences and not the vault.
  - 6. The setting does not change what syncs, so the same items appear as on the person's own device.
  - 7. The limits say that the platform's manager may ignore the marker, and the product cannot stop it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal line.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-700, ENC-520.
- **Acceptance:**
  - [ ] Copy is refused.
  - [ ] Quick view is off.
  - [ ] The marker is set.
  - [ ] The copy test exists.
  - [ ] Reading still works.
  - [ ] Sync is unchanged.
  - [ ] The manager limit is stated.
- **Test plan:** a copy test, a marker test, a sync test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`, `packages/core/src/private-vault/shared-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no shared setting to turn anything off. The nearest piece is `DEFAULT_RELOCK` (`packages/core/src/private-vault/relock.ts:20`), which sets timings rather than a mode.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-882 A vault left open on a shared device

- **Parent / sub-features:** parent ENC-880
- **What it does:** With the shared setting on, the vault locks on a five minute idle and on the browser tab being hidden, and it clears the rendered secrets.
- **Rules and edge cases:**
  - 1. Idle is measured from the last input in the vault, and the timer is on the device.
  - 2. A hidden tab locks the vault after thirty seconds, which is shorter than idle since a hidden tab is a walked away tab.
  - 3. Locking clears the decrypted secrets from memory and the rendered text from the page (ENC-510).
  - 4. A test asserts that a hidden tab locks after thirty seconds.
  - 5. A lock during an edit discards the edit and says so before locking where the platform allows a prompt.
  - 6. The lock does not sign the person out, and the next unlock needs the key again.
  - 7. The limits say that a lock cannot recall what was on screen before it, and the help says so.
- **Data:** none new.
- **API and events:** the vault locked event.
- **UI:** The lock screen.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-510, ENC-520.
- **Acceptance:**
  - [ ] Idle locks at five minutes.
  - [ ] A hidden tab locks at thirty seconds.
  - [ ] Memory and page are cleared.
  - [ ] The hidden tab test exists.
  - [ ] An edit is discarded with a prompt.
  - [ ] The key is needed again.
  - [ ] The screen limit is stated.
- **Test plan:** an idle test, a hidden tab test, a clear test.
- **Sources:** our design.
- **Baseline:** `[~]` the idle relock exists: `IDLE_DEFAULT_MS` and `IDLE_MAX_MS` (`packages/core/src/private-vault/relock.ts:7`, 9) bound how long an open vault stays open. Nothing distinguishes a shared device from a private one when applying them.
- **Arabic and RTL:** The lock screen is Arabic.

### ENC-883 A second person unlocking on the same device

- **Parent / sub-features:** parent ENC-880
- **What it does:** Two accounts can unlock on one device, and the vault keeps them apart and locks the first when the second unlocks.
- **Rules and edge cases:**
  - 1. The device holds one unlocked vault at a time, and a second unlock locks the first.
  - 2. The keys are never written to the same storage, so one account's key cannot open the other's items.
  - 3. The switch screen names the account that is locked and asks for its key again.
  - 4. A test asserts that unlocking the second account locks the first.
  - 5. The local cache is per account, so a search on one account does not return the other's items.
  - 6. Signing out of one account leaves the other's cache in place.
  - 7. The limits say that a shared device holds two people's ciphertext, and each needs their own key.
- **Data:** the account slot on the device.
- **API and events:** none.
- **UI:** The switch screen.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-500, ENC-560.
- **Acceptance:**
  - [ ] One vault is unlocked at a time.
  - [ ] Keys are kept apart.
  - [ ] The switch screen names the account.
  - [ ] The switch test exists.
  - [ ] The cache is per account.
  - [ ] Signing out is per account.
  - [ ] The two key limit is stated.
- **Test plan:** a switch test, a cache test, a sign out test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`, `packages/core/src/private-vault/shared-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a second person unlocking on the same device is not a case. `MAX_FAILED_ATTEMPTS = 5` (`packages/core/src/platform-lock/attempts.ts:12`) counts failures, not people.
- **Arabic and RTL:** The switch screen is Arabic.

### ENC-884 A shared device that is signed into a browser

- **Parent / sub-features:** parent ENC-880
- **What it does:** The product does not keep its own session on a shared device, and a page reload asks for the key again.
- **Rules and edge cases:**
  - 1. The product's own session token is kept in memory only, so a reload loses it.
  - 2. The vault key is never in the browser's storage on a shared device, and a test asserts that.
  - 3. A reload shows the sign in screen with the account named, since the account is not secret.
  - 4. The account's name in the browser's storage is the only thing kept, and the setting says so.
  - 5. The person can turn off even that, and the sign in screen then asks for the address each time.
  - 6. A test asserts that turning the account hint off leaves no account name in storage.
  - 7. The limits say that the browser's own history and the network's logs are outside the product's reach.
- **Data:** the account hint flag.
- **API and events:** none.
- **UI:** The sign in screen.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-500, ENC-510.
- **Acceptance:**
  - [ ] The session is in memory only.
  - [ ] The key is not in storage.
  - [ ] A reload asks for the key.
  - [ ] The account hint can be turned off.
  - [ ] The hint off test exists.
  - [ ] The setting is described.
  - [ ] The browser history limit is stated.
- **Test plan:** a storage scan test, a reload test, a hint test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no browser-sign-in case for a shared device. The nearest piece is `unlockInputAllowed` (`packages/core/src/platform-lock/attempts.ts:20`), which gates input after failures.
- **Arabic and RTL:** The sign in screen is Arabic.

### ENC-885 What the vault leaves on a shared device

- **Parent / sub-features:** parent ENC-880
- **What it does:** The product lists what stays on the device after a lock and offers one action to clear it.
- **Rules and edge cases:**
  - 1. The list names the encrypted local copy, the account hint, the device setting, and the logs.
  - 2. The clear action removes all four and keeps nothing, and it is offered on the shared setting screen.
  - 3. Clearing does not delete the account's data in the vault, since the device copy is one copy (ENC-877).
  - 4. A test asserts that the clear action leaves no product storage on the device.
  - 5. The list is shown before the clear action, so a person knows what goes.
  - 6. The action asks for the vault key when the vault is unlocked, since a clear is destructive.
  - 7. The limits say that the browser's cache and the platform's logs are outside the action's reach.
- **Data:** none new.
- **API and events:** none.
- **UI:** The list and the clear action.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-877, ENC-884.
- **Acceptance:**
  - [ ] Four items are listed.
  - [ ] The clear removes all four.
  - [ ] Account data survives.
  - [ ] The clear test exists.
  - [ ] The list comes first.
  - [ ] The key is required.
  - [ ] The cache limit is stated.
- **Test plan:** a clear test, a storage scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no statement of what the vault leaves behind on a shared device. The nearest piece is the relock settings above, which bound time rather than residue.
- **Arabic and RTL:** The list is Arabic.

### ENC-886 A shared device that is lost

- **Parent / sub-features:** parent ENC-880
- **What it does:** A person can remove a device from their account, and the removal means the device's copy is refused at the next check while the ciphertext on the disk stays.
- **Rules and edge cases:**
  - 1. The device list shows each device's last seen time and whether it is a shared device.
  - 2. Removing a device stops its sync and refuses its writes at the next check.
  - 3. The removal does not erase the encrypted copy on the disk, and the help says so.
  - 4. A test asserts that a removed device's write is refused.
  - 5. The key stays valid, so the disk copy is still openable with the key, and rotating the key is the remedy (ENC-600).
  - 6. The removal is recorded in the audit log with the time.
  - 7. The limits say that a lost shared device keeps its ciphertext, and the product cannot reach the disk.
- **Data:** the device record.
- **API and events:** the device removed event.
- **UI:** The device list.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-600, ENC-885.
- **Acceptance:**
  - [ ] The list shows last seen and the setting.
  - [ ] Removal refuses writes.
  - [ ] The disk copy is not erased.
  - [ ] The refusal test exists.
  - [ ] Rotation is the remedy.
  - [ ] The removal is audited.
  - [ ] The disk limit is stated.
- **Test plan:** a removal test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no lost-shared-device path. The nearest piece is `FALLBACK_BACKOFF_STEPS_MS` (`packages/core/src/platform-lock/attempts.ts:31`) with `fallbackBackoffMs` (37), which slow repeated fallback attempts.
- **Arabic and RTL:** The list is Arabic.

### ENC-887 A shared device used for a recovery

- **Parent / sub-features:** parent ENC-880; children ENC-790
- **What it does:** A recovery on a shared device works and leaves the new key on that device, so the product warns before it starts.
- **Rules and edge cases:**
  - 1. The recovery flow shows one warning on a shared device, since the new key will be on a device someone else may use.
  - 2. The warning names the two remedies: print the new key (ENC-860) and remove the device after (ENC-886).
  - 3. The warning does not block, since a person may have no other device.
  - 4. A test asserts that the warning appears once on a shared device.
  - 5. The recovery sets the shared setting on by default when it runs on a device with no setting, which is our choice.
  - 6. The new key is not written to the browser's storage, per the storage rule (ENC-884).
  - 7. The limits say that a recovery on a shared device is a real risk, and the warning is all the product can do.
- **Data:** none new.
- **API and events:** none.
- **UI:** The warning.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-790, ENC-860.
- **Acceptance:**
  - [ ] One warning appears.
  - [ ] Two remedies are named.
  - [ ] It does not block.
  - [ ] The warning test exists.
  - [ ] The setting defaults on.
  - [ ] The key is not in storage.
  - [ ] The recovery risk limit is stated.
- **Test plan:** a warning test, a default test, a storage scan test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`, `packages/core/src/private-vault/shared-device.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no recovery on a shared device, distinct from recovery anywhere else.
- **Arabic and RTL:** The warning is Arabic.

### ENC-888 A shared device with a second screen

- **Parent / sub-features:** parent ENC-880
- **What it does:** The vault masks secrets when the window loses focus on a shared device, so a second screen or a screen share shows no secret.
- **Rules and edge cases:**
  - 1. Losing window focus masks every revealed secret within one second.
  - 2. The mask stays until the person clicks the reveal again, and a reveal is per secret.
  - 3. A test asserts that a focus loss masks a revealed secret.
  - 4. The setting is on with the shared setting and off otherwise, and the help explains it.
  - 5. Screen sharing is not detectable by the product, and the help says the mask covers a lost focus and not a shared screen.
  - 6. Masking does not lock the vault, since a lock is a separate step (ENC-882).
  - 7. The limits say that a screen recorder running while the window has focus sees what the person sees.
- **Data:** none new.
- **API and events:** none.
- **UI:** The mask.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-882, ENC-700.
- **Acceptance:**
  - [ ] Focus loss masks within a second.
  - [ ] The mask needs a new click.
  - [ ] The mask test exists.
  - [ ] The setting follows the shared setting.
  - [ ] No screen share claim.
  - [ ] Masking does not lock.
  - [ ] The recorder limit is stated.
- **Test plan:** a mask test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device-setting.ts`, `packages/core/src/private-vault/shared-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no second-screen case. `PICKER_HOLD_MS` (`packages/core/src/private-vault/relock.ts:11`) keeps a vault open during a picker and says nothing about a screen.
- **Arabic and RTL:** The mask text is Arabic.

### ENC-889 What a shared device setting cannot promise

- **Parent / sub-features:** parent ENC-880
- **What it does:** The limits are stated, because a setting feels like protection from another person at the keyboard.
- **Rules and edge cases:**
  - 1. It cannot detect that a device is shared, and the person turns it on.
  - 2. It cannot keep a key out of a running process's memory while the vault is unlocked.
  - 3. It cannot reach a browser's cache, history, or the platform's logs.
  - 4. It cannot stop a screen recorder or a camera pointed at the screen.
  - 5. It cannot erase the encrypted copy on the disk when a device is removed.
  - 6. It cannot shorten a session on a device where the platform restores a background page, and the hidden tab rule narrows it.
  - 7. Nothing here weakens a permission check, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the shared device help.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-880, ENC-885, ENC-886.
- **Acceptance:**
  - [ ] The detection limit is stated.
  - [ ] The memory limit is stated.
  - [ ] The browser data limit is stated.
  - [ ] The recorder limit is stated.
  - [ ] The disk copy limit is stated.
  - [ ] The restored page limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no limits statement for a shared device. The nearest bounds are the relock timings (`packages/core/src/private-vault/relock.ts:7`-12).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
