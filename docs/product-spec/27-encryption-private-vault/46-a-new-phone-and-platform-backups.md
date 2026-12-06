# 27.46 A new phone and a platform backup

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Getting a new device is the moment a vault either comes back or does not. These entries say what transfers, what must not, and what the person is told.

### ENC-450 What a platform backup may contain

- **Parent / sub-features:** children ENC-451 (restore), ENC-452 (what must not), ENC-453 (new device), ENC-459 (limits)
- **What it does:** The vault's local data is excluded from platform backups by default, and the exclusion is a decision the person can see rather than a silent default.
- **Rules and edge cases:**
  - 1. The encrypted store and the wrapped device key are marked as excluded from the platform's cloud backup, using the platform's own exclusion mechanism.
  - 2. The settings page states the exclusion in one line, so a person does not assume their vault is in their phone backup.
  - 3. A person can include the encrypted store in a platform backup as an opt in, and the settings text says that the wrapped key still needs the platform key store to open it.
  - 4. The write queue is never included in a platform backup, because a queued write replayed on a different device could duplicate content.
  - 5. The decrypted cache is never included in any backup, on any setting.
  - 6. A change to the exclusion applies to the next backup, not to one already made, and the settings text says so.
  - 7. A test asserts the exclusion flags on the stored files for each platform's mechanism.
- **Data:** a per device backup inclusion setting.
- **API and events:** none.
- **UI:** The one line and the opt in setting.
- **Repo placement:** `packages/core/src/vault/platform-backup.ts` (new).
- **Dependencies:** ENC-440, ENC-452, ENC-110.
- **Acceptance:**
  - [ ] The store and key are excluded by default.
  - [ ] The exclusion is stated in settings.
  - [ ] Opt in exists and says the key store is still needed.
  - [ ] The queue is never included.
  - [ ] The cache is never included.
  - [ ] Changes apply to the next backup and say so.
  - [ ] The exclusion flag test exists.
- **Test plan:** a file attribute test per platform, a settings render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no platform backup handling exists: `packages/core/src/vault/platform-backup.ts` is absent. `apps/web/app/backup/page.tsx` is the app's own backup page and never touches a vault.
- **Arabic and RTL:** The one line is a single Arabic sentence.

### ENC-451 Restoring from a platform backup

- **Parent / sub-features:** parent ENC-450
- **What it does:** A restore that finds a vault it cannot open says so plainly, rather than showing an empty vault or a broken one.
- **Rules and edge cases:**
  - 1. On start, a restored store without a matching platform key entry shows a state that says the vault data came back but its key did not.
  - 2. That state offers two routes: sign in to re-enrol the device and fetch the vault again, or remove the unusable local data.
  - 3. The state never shows item titles from the restored store, because they are ciphertext and pretending otherwise would mislead.
  - 4. A restore that finds both the store and the key entry opens normally, and the app verifies the key against a stored check value before claiming success.
  - 5. A failed verification shows the same unusable state rather than a partial vault.
  - 6. The state is shown once per start until it is resolved, not on every navigation.
  - 7. The debug log records which of the two cases happened, with no content.
- **Data:** a key check value stored with the wrapped key.
- **API and events:** none.
- **UI:** The two route state.
- **Repo placement:** `packages/core/src/vault/platform-backup.ts` (new).
- **Dependencies:** ENC-450, ENC-110, ENC-441.
- **Acceptance:**
  - [ ] The missing key state exists.
  - [ ] Both routes are offered.
  - [ ] No titles are shown from ciphertext.
  - [ ] The check value is verified before success.
  - [ ] A failed verification uses the same state.
  - [ ] The state appears once per start.
  - [ ] The log records the case only.
- **Test plan:** a restore fixture test per case, a check value mismatch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no restore from a platform backup.
- **Arabic and RTL:** Both route labels are short Arabic phrases.

### ENC-452 What must never be in a backup

- **Parent / sub-features:** parent ENC-450
- **What it does:** A short list of things is never written to a place the vault does not control, and the list is enforced by code rather than by review.
- **Rules and edge cases:**
  - 1. Never: the decrypted cache, the write queue, a plaintext export in progress, the PIN, any unwrapped key, and the key check value's preimage.
  - 2. The rule is enforced by writing those items under a directory the platform backup excludes, and a test asserts the directory attribute.
  - 3. A temporary file written during an export is deleted in a finally block, so a crash does not leave it behind.
  - 4. A crash that does leave a temporary file is cleaned at the next start, before the vault unlocks.
  - 5. The cleanup runs even when the vault cannot unlock, because a leftover plaintext file is worse than a locked vault.
  - 6. A test that lists the temporary directory after a simulated crash asserts it is empty.
  - 7. The list of six items is in one constant used by the writers, so a new writer cannot forget it.
- **Data:** a directory exclusion constant and a cleanup routine.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/temp-files.ts` (new).
- **Dependencies:** ENC-450, ENC-300, ENC-392.
- **Acceptance:**
  - [ ] The six item list exists as one constant.
  - [ ] The excluded directory attribute is tested.
  - [ ] Temporary export files are deleted in a finally block.
  - [ ] Startup cleanup runs before unlock.
  - [ ] Cleanup runs even when unlock fails.
  - [ ] The crash test asserts an empty directory.
  - [ ] Writers all use the constant.
- **Test plan:** a simulated crash test, a directory attribute test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no temp file rule and no statement of what must never be in a backup.
- **Arabic and RTL:** Developer facing, English only, and the rule is noted so the constant is not translated.

### ENC-453 Setting up a new phone

- **Parent / sub-features:** parent ENC-450; children ENC-110
- **What it does:** A new phone enrols as a new device with a new key, and the person is told that the old device stays enrolled until they remove it.
- **Rules and edge cases:**
  - 1. The new phone runs the key ceremony and gets its own device key and its own wrapped vault key.
  - 2. The ceremony notice states that the old device is still enrolled and shows a list of enrolled devices with a remove action.
  - 3. The new phone fetches content from the service rather than from the old device, because there is no device to device transfer.
  - 4. A person who has no other enrolled device and no recovery route is told, before the ceremony, that losing this phone loses the vault.
  - 5. The ceremony does not require the old device to be present or online.
  - 6. The new phone's first sync uses the full resync path if the vault is large (ENC-375), and the storage check runs before it starts.
  - 7. The old device receives a security notice that a new device enrolled, with the label and the time, and no location.
- **Data:** a device record with a label and an enrolment time.
- **API and events:** the enrolment endpoint and the security notice.
- **UI:** The ceremony with the device list and the remove action.
- **Repo placement:** `packages/core/src/vault/enrolment.ts` (new).
- **Dependencies:** ENC-110, ENC-375, ENC-406.
- **Acceptance:**
  - [ ] The new phone gets its own keys.
  - [ ] The old device is named as still enrolled with a remove action.
  - [ ] Content comes from the service.
  - [ ] The last device warning appears before the ceremony.
  - [ ] No old device presence is needed.
  - [ ] The large vault path checks storage.
  - [ ] The security notice names the label and time.
- **Test plan:** an enrolment fixture test, a notice test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no enrolment module exists: `packages/core/src/vault/enrolment.ts` is absent.
- **Arabic and RTL:** The device list shows labels as stored and the times in the reader's timezone.

### ENC-454 Moving a vault between platforms

- **Parent / sub-features:** parent ENC-450; children ENC-350
- **What it does:** Moving from one phone platform to another is a new enrolment plus a resync, and no local file is moved by hand.
- **Rules and edge cases:**
  - 1. The supported route is: enrol the new platform device, resync, then remove the old device.
  - 2. The product does not offer a local export and import as the migration route, because a plaintext file on disk is the risk the vault exists to avoid.
  - 3. A person who insists on an export gets the standard encrypted export (ENC-190), which needs the passphrase they set.
  - 4. The old platform's store is deleted when the old device is removed, not at the enrolment.
  - 5. The new device's first unlock requires the PIN or the platform authentication, and a remembered unlock never transfers.
  - 6. The migration guide names the four steps in order, in one page, without a matrix of options.
  - 7. The guide states that a person with no recovery route should set one up before starting, because the ceremony creates a new key.
- **Data:** none new.
- **API and events:** none.
- **UI:** The migration guide page.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/moving-platforms.md` (new).
- **Dependencies:** ENC-453, ENC-190, ENC-394.
- **Acceptance:**
  - [ ] The four step route is the supported one.
  - [ ] No plaintext file migration route exists.
  - [ ] The encrypted export is the alternative with a passphrase.
  - [ ] The old store is deleted at removal.
  - [ ] The new unlock needs authentication.
  - [ ] The guide is one page with four steps.
  - [ ] The recovery advice comes before step one.
- **Test plan:** a guide review against the steps, a test that no plaintext import route is exposed.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no migration guide exists: `docs/product-spec/27-encryption-private-vault/moving-platforms.md` is not in the tree.
- **Arabic and RTL:** The guide is written per language and the four steps are numbered lists in both directions.

### ENC-455 The old phone after the new one

- **Parent / sub-features:** parent ENC-450; children ENC-397
- **What it does:** An old phone keeps working until it is removed, and the product makes removal the obvious next step without forcing it.
- **Rules and edge cases:**
  - 1. The old device stays fully functional, including unlocking and syncing, until it is removed.
  - 2. The new device's security notice and the device list both offer the remove action.
  - 3. Removing the old device deletes its keys and store at its next check, and the person sees the removal in the device list immediately.
  - 4. A device that is never removed stays listed as inactive after 30 days, and the list shows the last active time.
  - 5. The product never auto removes an old device, because a person may still be using it.
  - 6. A person can remove a device that is offline, and the removal takes effect when it next checks in, which may be never.
  - 7. The removal notice names what was deleted on that device in one sentence.
- **Data:** a per device last active time and removal record.
- **API and events:** the removal endpoint.
- **UI:** The device list with the remove action and the inactive mark.
- **Repo placement:** `packages/core/src/vault/devices.ts` (new).
- **Dependencies:** ENC-397, ENC-394, ENC-453.
- **Acceptance:**
  - [ ] The old device works until removed.
  - [ ] Both places offer removal.
  - [ ] Removal deletes at the next check.
  - [ ] The 30 day inactive mark exists.
  - [ ] No automatic removal.
  - [ ] Offline removal is allowed and may never apply.
  - [ ] The notice names what was deleted.
- **Test plan:** a removal test with an offline device, an inactive mark test.
- **Sources:** our design.
- **Baseline:** `[~]` device records exist and no vault device module does: `sync_devices` (`packages/db/src/schema.ts:2234`) and `paired_devices` (`:7757`) record devices, and `packages/core/src/vault/devices.ts` is absent.
- **Arabic and RTL:** The one sentence notice is Arabic and the last active time renders in the reader's timezone.

### ENC-456 A lost phone

- **Parent / sub-features:** parent ENC-450; children ENC-398
- **What it does:** A lost phone is handled by removing it, and the product says what removal can and cannot reach.
- **Rules and edge cases:**
  - 1. The device list is reachable from any other signed in device and from the account page on the web.
  - 2. Removal takes effect at the lost device's next check, so a phone that is offline keeps its copy until it connects.
  - 3. The removal rotates the vault key so new content is not readable with the lost device's key (ENC-330).
  - 4. Content already on the lost phone and unlocked at the time stays readable to whoever holds it, and the product says so plainly.
  - 5. The person is offered a session sign out everywhere in the same flow, because a lost phone is often a lost account session.
  - 6. The product never claims a remote wipe, because the platform's own wipe is outside the app and may not run.
  - 7. The removal and the rotation both appear in the audit log with the time and the person.
- **Data:** a lost device flag on the removal record.
- **API and events:** the removal and rotation endpoints.
- **UI:** The lost phone flow with the sign out everywhere action.
- **Repo placement:** `packages/core/src/vault/devices.ts` (new).
- **Dependencies:** ENC-397, ENC-330, ENC-398.
- **Acceptance:**
  - [ ] The list is reachable from another device and the web.
  - [ ] Removal applies at the next check.
  - [ ] Rotation follows removal.
  - [ ] The unlocked copy limit is stated.
  - [ ] Sign out everywhere is offered.
  - [ ] No remote wipe claim.
  - [ ] Both actions are in the audit log.
- **Test plan:** a removal and rotation test, a copy review of the limits line.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no lost phone handling.
- **Arabic and RTL:** The flow labels are short Arabic phrases and the times render in the reader's timezone.

### ENC-457 Selling or giving away a phone

- **Parent / sub-features:** parent ENC-450; children ENC-394
- **What it does:** Handing a phone to someone else has its own checklist, because a factory reset alone may leave a platform backup behind.
- **Rules and edge cases:**
  - 1. The checklist is: remove the device from the account, confirm the removal in the device list, then reset the phone.
  - 2. The order matters, because a reset first leaves a device that still appears enrolled and a person who cannot remove it from that phone.
  - 3. The checklist says that a platform backup may still hold the encrypted store if the person opted in, and that the key needs the platform key store to open it.
  - 4. The checklist says that a backup of the platform key store on that account is outside the vault's control.
  - 5. The removal from another device covers the case where the phone is already reset, and the checklist names that route.
  - 6. The checklist is one page, with the three steps and the two caveats, and no branching.
  - 7. The device list shows a removed device as removed with its date, so the person can confirm the step worked.
- **Data:** a removed status with a date in the device list.
- **API and events:** none.
- **UI:** The checklist page and the removed status.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/giving-away-a-phone.md` (new).
- **Dependencies:** ENC-394, ENC-450, ENC-455.
- **Acceptance:**
  - [ ] The three steps are in the stated order.
  - [ ] The reset first case is explained.
  - [ ] The opt in backup caveat is stated.
  - [ ] The platform key store caveat is stated.
  - [ ] The removed from another device route is named.
  - [ ] The page has no branching.
  - [ ] The removed status shows a date.
- **Test plan:** a checklist review, a device list status test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no checklist exists: `docs/product-spec/27-encryption-private-vault/giving-away-a-phone.md` is not in the tree.
- **Arabic and RTL:** The checklist is written per language and the dates render in the reader's timezone.

### ENC-458 A device that comes back after removal

- **Parent / sub-features:** parent ENC-450; children ENC-373
- **What it does:** A removed device that reconnects learns it was removed and is offered an export before its local data is deleted.
- **Rules and edge cases:**
  - 1. The device's next check finds its status is removed and stops all sync before sending anything.
  - 2. It shows one screen that says it was removed, by whom, and when, and offers an export of what is still readable locally.
  - 3. The export uses the standard encrypted export with a passphrase the person sets, because the vault key may already be rotated.
  - 4. After the export or the choice to skip, the local store, keys, and queue are deleted.
  - 5. The queue is deleted rather than replayed, because a removed device must not write to the workspace.
  - 6. The screen cannot be dismissed without a choice, so the local data is not left indefinitely.
  - 7. The removal screen is the same on every platform, with the same three facts, so support can describe it once.
- **Data:** a removed status with the removing person and time.
- **API and events:** the device status check.
- **UI:** The removal screen with the export action.
- **Repo placement:** `packages/core/src/vault/devices.ts` (new).
- **Dependencies:** ENC-373, ENC-190, ENC-394.
- **Acceptance:**
  - [ ] Sync stops before sending.
  - [ ] The screen names who and when.
  - [ ] The export is encrypted with a passphrase.
  - [ ] Local data is deleted after the choice.
  - [ ] The queue is deleted, not replayed.
  - [ ] The screen needs a choice to dismiss.
  - [ ] The screen is identical across platforms.
- **Test plan:** a removed device fixture test, a queue deletion test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-and-new-phone.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no state for a device that comes back after removal.
- **Arabic and RTL:** The screen gives the three facts as separate Arabic sentences.

### ENC-459 What a backup and a new phone cannot promise

- **Parent / sub-features:** parent ENC-450
- **What it does:** The limits are stated, because a new phone is when people discover what a backup really held.
- **Rules and edge cases:**
  - 1. A platform backup cannot restore a vault whose wrapped key did not come back, and the app says so instead of showing an empty vault.
  - 2. A backup cannot restore the write queue, so unsent writes from the old phone are lost with it.
  - 3. A new phone cannot read the old phone's local copy, because there is no device to device transfer by design.
  - 4. A removed device keeps whatever was unlocked on it until the platform wipes it, and the product cannot reach that.
  - 5. A person with one device and no recovery route can lose the vault by losing the phone, and the product says so before the ceremony.
  - 6. A platform key store backup is outside the vault's control, and the product never claims otherwise.
  - 7. No backup setting weakens encryption, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the backup settings help.
- **Repo placement:** `packages/core/src/vault/platform-backup.ts` (new).
- **Dependencies:** ENC-451, ENC-453, ENC-458.
- **Acceptance:**
  - [ ] The missing key limit is stated.
  - [ ] The queue loss is stated.
  - [ ] No device to device transfer is stated.
  - [ ] The removed device limit is stated.
  - [ ] The single device warning exists.
  - [ ] The key store limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a backup settings render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no backup or new phone support, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
