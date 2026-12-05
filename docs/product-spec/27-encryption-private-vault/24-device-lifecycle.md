# 27.24 The life of a device

**Status:** reachable - `apps/web/src/server/handlers/devices/pairing/route.ts` exists and the import graph reaches it; `packages/core/tests/auth-member-sessions.test.ts` imports it; not driven in a browser.

A device ends in one of several ways, and the vault behaves differently in each. These entries cover uninstall, operating system backups, wipes and the old phone in a drawer.

### ENC-230 Uninstalling the app

- **Parent / sub-features:** children ENC-231 (os backup), ENC-234 (wipe), ENC-236 (old device)
- **What it does:** Uninstalling removes the local vault data and the device key, and the app states what remains on the service before it happens.
- **Rules and edge cases:**
  - 1. The uninstall is an operating system action, so the app cannot run code at that moment; it therefore shows the consequences in settings before the fact.
  - 2. Removed locally: the encrypted database, the device key, the unlock record, the local index and the caches.
  - 3. Remaining on the service: the encrypted sync data if sync was on (ENC-078), the device row until it is revoked, and the audit events about the device.
  - 4. A reinstall is a new device with a new key, and joining requires approval or the recovery key (ENC-108).
  - 5. The settings page offers a revoke-this-device action to run before uninstalling, which removes the device row immediately.
  - 6. A test asserts that a reinstall without a join cannot read any synced ciphertext.
- **Data:** `devices` (per ENC-026).
- **API and events:** `POST /api/devices/:id/revoke`; audit `device.revoked`.
- **UI:** The settings section with the consequences and the revoke action.
- **Repo placement:** `apps/web/src/app/(settings)/devices/`, `packages/core/src/vault/device.ts` (new).
- **Dependencies:** ENC-026, ENC-108, ENC-078.
- **Acceptance:**
  - [ ] Consequences are shown before the fact.
  - [ ] Five things are removed locally.
  - [ ] Three things remain on the service.
  - [ ] A reinstall is a new device.
  - [ ] The revoke action exists.
  - [ ] The reinstall test exists.
- **Test plan:** the reinstall test in CI, manual script (uninstall and reinstall).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no stated uninstall behaviour. Nearest are `packages/core/src/platform-storage/` (`packages/core/src/platform-storage/index.ts`, `packages/core/src/platform-storage/quota.ts`, `packages/core/src/platform-storage/tabs-and-versions.ts`) and `DEVICE_LOCAL_TABLES` (`packages/db/src/backup.ts:89`).
- **Arabic and RTL:** The consequences are five short Arabic lines, each starting with a noun.

### ENC-231 Operating system backups

- **Parent / sub-features:** children ENC-231.1 (risk), ENC-231.2 (control), ENC-231.3 (statement)
- **What it does:** The app states that the operating system may back up its data, and the only thing that protects a vault in that backup is the encryption itself.
- **Rules and edge cases:**
  - 1. A platform backup can copy the app's database and, on some platforms, the keychain entry.
  - 2. The app cannot reliably exclude itself from every platform backup, so it does not claim to.
  - 3. The protection is that the vault data is ciphertext and the key is wrapped by the unlock method, so a backup without the unlock secret is not readable.
  - 4. The statement appears in the security note with the same words in both languages.
  - 5. Where the platform offers an exclusion flag, the app sets it for the cache directories and for the local index, since those are derived data.
  - 6. A test asserts that the exclusion flags are set on the derived-data directories.
- **Data:** no table.
- **API and events:** none.
- **UI:** The security note statement.
- **Repo placement:** platform app configuration, `apps/web/src/i18n/`.
- **Dependencies:** ENC-210, ENC-218, ENC-089.
- **Acceptance:**
  - [ ] The risk is stated.
  - [ ] No exclusion claim is made for the database.
  - [ ] The encryption reasoning is stated.
  - [ ] The statement matches across languages.
  - [ ] Derived directories are excluded where possible.
  - [ ] The flag test exists.
- **Test plan:** the flag test in CI, manual script (read the security note).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `osBackupExcludes(kind)` (`packages/core/src/platform-storage-locations/index.ts:76`) states that user content is never excluded from an OS backup and derived data is, with `tokenStorageLocation(): 'keychain'` (87) and `writesToInstallDir(): false` (93) beside it. NOT BUILT: a statement of what an OS backup of the vault actually holds; nearest `backupFileSchema` (`packages/db/src/backup.ts:38`).
- **Arabic and RTL:** The statement is two Arabic sentences with no jargon.

### ENC-232 Restoring a device from an operating system backup

- **Parent / sub-features:** children ENC-232.1 (state), ENC-232.2 (join), ENC-232.3 (mismatch)
- **What it does:** A device restored from a platform backup comes back as the same device only if its key survived, and otherwise it is treated as new.
- **Rules and edge cases:**
  - 1. If the key survived, the device keeps its identity and its unlock record, and the vault opens as before.
  - 2. If the key did not survive, the app shows `missing_device_key` (ENC-124) and offers join or recovery.
  - 3. The device row on the service is not duplicated, since the device id is the same when the key survived and a new id otherwise.
  - 4. A restored device whose key survived but whose record is older than the current recovery key is told the recovery key changed (ENC-227).
  - 5. The app never asks the person to re-enter a passphrase that it could have kept, and never silently regenerates a key.
  - 6. A test restores a backup with and without the key and asserts the two paths.
- **Data:** `devices`.
- **API and events:** none.
- **UI:** The two paths, reused from ENC-124.
- **Repo placement:** `packages/core/src/vault/device.ts`.
- **Dependencies:** ENC-231, ENC-124, ENC-227.
- **Acceptance:**
  - [ ] Key survived means same identity.
  - [ ] Key missing means join or recovery.
  - [ ] No duplicated device row.
  - [ ] A stale recovery record is reported.
  - [ ] No silent regeneration.
  - [ ] The two-path test exists.
- **Test plan:** the two-path test in CI, manual script (restore a platform backup).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no defined restore behaviour. Nearest are `assertBackupChecksum` (`packages/db/src/backup.ts:71`) and `packages/db/src/backup-manifest.ts`.
- **Arabic and RTL:** The paths reuse the existing Arabic screens.

### ENC-233 A device that is lost but not wiped

- **Parent / sub-features:** children ENC-233.1 (revoke), ENC-233.2 (effect), ENC-233.3 (limits)
- **What it does:** Revoking a lost device stops its future sync, and the entry states what a thief with the device and the unlock secret could still read.
- **Rules and edge cases:**
  - 1. Revocation is available from any other device or from the account settings on the web, and requires a signed-in session.
  - 2. A revoked device cannot sync, cannot join again without approval, and its requests are refused.
  - 3. Data already on the device stays until it is wiped or the app is removed, and the entry says so plainly.
  - 4. A person who had the unlock secret and the device can read what was already synced, which is why the recovery path is to change the unlock method and rotate the vault key (ENC-063).
  - 5. Rotation re-wraps for remaining devices and re-encrypts items over time (ENC-062), so a revoked device's old ciphertext becomes useless only as items are re-encrypted.
  - 6. A test asserts that a revoked device's sync request is refused after revocation.
- **Data:** `devices`.
- **API and events:** revoke route; audit `device.revoked`.
- **UI:** The revoke action with the plain statement.
- **Repo placement:** `apps/web/src/app/(settings)/devices/`, `packages/core/src/vault/device.ts`.
- **Dependencies:** ENC-026, ENC-063, ENC-062.
- **Acceptance:**
  - [ ] Revocation works from two places.
  - [ ] A revoked device cannot sync or rejoin.
  - [ ] Local data is admitted to stay.
  - [ ] The rotation path is named.
  - [ ] Re-encryption is progressive.
  - [ ] The sync refusal test exists.
- **Test plan:** the refusal test in CI, manual script (revoke a device and use it).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: revocation - `POST /api/devices/pairing` with `action: 'revoke'` (`apps/web/src/server/handlers/devices/pairing/route.ts:60`) over `revokePairedDevice`, and `GET` lists revoked devices (53). NOT BUILT: the stated limits.
- **Arabic and RTL:** The statement is one Arabic sentence that names the device and the risk.

### ENC-234 A remote wipe request

- **Parent / sub-features:** children ENC-234.1 (what), ENC-234.2 (no proof), ENC-234.3 (record)
- **What it does:** A person can ask the service to mark a device for wipe, and the device deletes its local vault data the next time it reaches the service.
- **Rules and edge cases:**
  - 1. The request sets a wipe flag on the device row, and the flag is the only thing the service does.
  - 2. The device on its next request deletes its local vault data, key, unlock record and caches, then reports completion.
  - 3. The service cannot confirm the wipe happened until the device reports, and the interface says `pending` until then.
  - 4. A device that never reconnects is never wiped, and the entry says so rather than promising otherwise.
  - 5. The wipe is recorded with the request time and the completion time when it arrives.
  - 6. A test asserts that a device with the flag set deletes its local data on the next request and reports.
- **Data:** `devices.wipe_requested_at`, `wiped_at`.
- **API and events:** `POST /api/devices/:id/wipe`; audit `device.wipe_requested`, `device.wiped`.
- **UI:** The pending and completed states.
- **Repo placement:** `apps/web/src/app/(settings)/devices/`, `packages/core/src/vault/device.ts`.
- **Dependencies:** ENC-233, ENC-210, ENC-039.
- **Acceptance:**
  - [ ] The flag is the only server action.
  - [ ] The device deletes five things.
  - [ ] Pending is shown until a report arrives.
  - [ ] Never-reconnecting devices are admitted.
  - [ ] Both times are recorded.
  - [ ] The wipe test exists.
- **Test plan:** the wipe test in CI, manual script (request a wipe on a fixture device).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no remote wipe. Nearest are `WIPE_THRESHOLD = 15` (`packages/core/src/private-vault/unlock-attempts.ts:18`), a local wipe after failed attempts, and `ShredScope` including `'device_wipe'` (`packages/core/src/private-vault/shred.ts:13`).
- **Arabic and RTL:** The two states are two fixed Arabic words.

### ENC-235 A factory reset

- **Parent / sub-features:** children ENC-235.1 (effect), ENC-235.2 (service), ENC-235.3 (statement)
- **What it does:** A factory reset removes the device's keys, and the device row stays on the service until it is revoked or expires.
- **Rules and edge cases:**
  - 1. The reset removes everything the app stored, including the key, so the device cannot read synced ciphertext afterward.
  - 2. The service does not learn about the reset until the device row is revoked or a new device joins with the same name.
  - 3. A device row with no activity for 180 days (`proposal`) is marked inactive and shown as such, without being deleted, since deletion would hide a device that might still exist.
  - 4. An inactive device can be revoked in one action, which also clears its wrapped keys if any are stored for it (ENC-073).
  - 5. The statement about the row remaining appears on the device list.
  - 6. A test asserts that an inactive device's wrapped key is removed on revoke.
- **Data:** `devices.last_seen_at`, `state`.
- **API and events:** a daily job marks inactive; revoke route.
- **UI:** The inactive label and the revoke action.
- **Repo placement:** `packages/core/src/vault/device.ts`, `apps/web/src/app/(settings)/devices/`.
- **Dependencies:** ENC-233, ENC-073, ENC-026.
- **Acceptance:**
  - [ ] The reset removes the key locally.
  - [ ] The service learns only on revoke or rejoin.
  - [ ] 180 days marks inactive without deletion.
  - [ ] Revoking an inactive device clears wrapped keys.
  - [ ] The statement is on the list.
  - [ ] The wrapped-key test exists.
- **Test plan:** the wrapped-key test in CI, manual script (mark a device inactive and revoke it).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no inactive state. Nearest are `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`) and `'device_wipe'` (`packages/core/src/private-vault/shred.ts:13`).
- **Arabic and RTL:** The inactive label is one Arabic word.

### ENC-236 The old device in a drawer

- **Parent / sub-features:** children ENC-236.1 (risk), ENC-236.2 (advice), ENC-236.3 (check)
- **What it does:** The device list tells a person what an old device can still do, and offers the two actions that reduce it: revoke and rotate.
- **Rules and edge cases:**
  - 1. An old device that is still signed in can read what it already synced and can sync new changes.
  - 2. The device list shows the last activity time so an unused device is visible.
  - 3. The two offered actions are revoke (stops future sync) and rotate the vault key (ENC-063), with one line on what each does.
  - 4. Rotation is offered only when the person has another device to keep, since rotating with one device is a no-op with extra work.
  - 5. The advice names the device by its label, so the person knows which one to look for.
  - 6. A test asserts that the rotation option is hidden when only one device remains.
- **Data:** `devices`.
- **API and events:** none beyond the two existing actions.
- **UI:** The two actions with their lines.
- **Repo placement:** `apps/web/src/app/(settings)/devices/`.
- **Dependencies:** ENC-233, ENC-063, ENC-139.
- **Acceptance:**
  - [ ] The risk is stated.
  - [ ] Last activity is shown.
  - [ ] Two actions with one line each.
  - [ ] Rotation is hidden with one device.
  - [ ] The advice names the device.
  - [ ] The hidden-option test exists.
- **Test plan:** the option test in CI, manual script (read the device list).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no advice. Nearest are `SESSION_STALE_DAYS = 30` (`packages/core/src/auth/session.ts:51`) and `BACKGROUND_DEFAULT_MS` (`packages/core/src/private-vault/relock.ts:10`).
- **Arabic and RTL:** The device label is as authored and the two lines are Arabic.

### ENC-237 A device whose clock is wrong

- **Parent / sub-features:** children ENC-237.1 (detect), ENC-237.2 (effect), ENC-237.3 (fix)
- **What it does:** A device whose clock is far off is told once, and the app keeps working because nothing in the vault depends on the device clock.
- **Rules and edge cases:**
  - 1. The check compares the device clock with the server time on the first request of a session, and a difference over 24 hours triggers one line.
  - 2. Nothing in the vault depends on the device clock for correctness, since versions order writes (ENC-220) and server time orders events.
  - 3. Signed requests have a five minute window (ENC-022), so a large skew would break them; the line says signing may fail until the clock is fixed.
  - 4. The line appears at most once per session and never blocks.
  - 5. A person who fixes the clock sees no further lines.
  - 6. A test sets a clock back two days and asserts that local reads work and signed requests are refused with a clear code.
- **Data:** no table.
- **API and events:** none.
- **UI:** The one line.
- **Repo placement:** `packages/core/src/vault/device.ts`, `packages/core/src/identity-crypto.ts`.
- **Dependencies:** ENC-225, ENC-022, ENC-124.
- **Acceptance:**
  - [ ] The 24 hour threshold.
  - [ ] Nothing depends on the clock for correctness.
  - [ ] The signing consequence is stated.
  - [ ] Once per session and never blocking.
  - [ ] Fixing the clock clears it.
  - [ ] The skew test exists.
- **Test plan:** the skew test in CI, manual script (set the clock back and read an item).
- **Sources:** our design; `SIGNED_REQUEST_WINDOW_MS` in `packages/core/src/identity-crypto.ts` is the five minute window this entry references.
- **Baseline:** `[~]` BUILT: `CLOCK_SKEW_NOTICE_MS = 5 * 60 * 1000` and `skewCausesSignOut(): false` (`packages/core/src/platform-auth/index.ts:86`, 88). NOT BUILT: a clock check before a vault operation; nearest is the pairing expiry comparison (`packages/core/src/device-discovery/pairing-session.ts:86`), which compares a parsed time against the device clock with no skew allowance.
- **Arabic and RTL:** The line is one Arabic sentence naming the clock and the signing effect.

### ENC-238 Deleting the account from a device

- **Parent / sub-features:** children ENC-238.1 (order), ENC-238.2 (local), ENC-238.3 (record)
- **What it does:** Deleting the account removes the vault from every device, and the device that started the deletion removes its local data before the request is sent.
- **Rules and edge cases:**
  - 1. Order on the starting device: confirm, destroy the local data key, then send the deletion request.
  - 2. The other devices learn on their next request and delete local vault data, with no further confirmation, since the account is gone.
  - 3. A device that never reconnects keeps its ciphertext, which is unreadable once the account's keys are gone, and the entry says so.
  - 4. The deletion record names the devices that reported completion and the ones that did not.
  - 5. The person is told once that devices which do not reconnect keep unreadable data.
  - 6. A test asserts that a second device deletes its vault on the request after the account deletion commits.
- **Data:** `devices`, `deletion_requests` (per PRM-145).
- **API and events:** the deletion route; audit `account.deleted`.
- **UI:** The confirmation and the completion summary.
- **Repo placement:** `apps/web/src/app/(settings)/account/delete/`, `packages/core/src/vault/device.ts`.
- **Dependencies:** ENC-230, PRM-054, ENC-039.
- **Acceptance:**
  - [ ] Three steps in order on the starting device.
  - [ ] Other devices delete without confirmation.
  - [ ] Non-reconnecting devices are admitted to keep unreadable data.
  - [ ] The record names both device groups.
  - [ ] The person is told once.
  - [ ] The second-device test exists.
- **Test plan:** the second-device test in CI, manual script (delete an account with two fixture devices).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no coordination. Nearest are `ShredScope` including `'account_delete'` (`packages/core/src/private-vault/shred.ts:13`) and `SessionState` `'revoked'` (`packages/core/src/auth/session.ts:86`).
- **Arabic and RTL:** The summary lists device labels as authored with Arabic headings.

### ENC-239 What survives every path

- **Parent / sub-features:** children ENC-239.1 (list), ENC-239.2 (why), ENC-239.3 (check)
- **What it does:** The entry names the small set of things that survive any device ending, so nobody assumes a wipe removes everything everywhere.
- **Rules and edge cases:**
  - 1. Survives: audit events about the device, the account's own profile, the encrypted sync data until the account is deleted, and any copy the person saved outside the vault.
  - 2. Each item is listed with the reason it survives and the action that removes it, which for the audit log is the retention rule and for a saved copy is nothing.
  - 3. The list is the same for uninstall, wipe, reset and account deletion, with the differences marked per row.
  - 4. A saved copy outside the vault is the only item with no removal action, and the row says so plainly.
  - 5. The list appears in the security note as a short table.
  - 6. A test asserts that the table rows match the four device-ending paths.
- **Data:** no table.
- **API and events:** none.
- **UI:** The table in the security note.
- **Repo placement:** `apps/web/src/i18n/`, this file.
- **Dependencies:** ENC-230, ENC-234, ENC-238, ENC-089.
- **Acceptance:**
  - [ ] Four survivors.
  - [ ] Each has a reason and a removal action.
  - [ ] Differences are marked per path.
  - [ ] The saved copy has no removal action and says so.
  - [ ] The table is in the security note.
  - [ ] The row-match test exists.
- **Test plan:** the table test in CI, manual script (read the note).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no table. Nearest is `DEVICE_LOCAL_TABLES` (`packages/db/src/backup.ts:89`), whose own comment states that wrapped vault keys, security state and the shred log never leave the device.
- **Arabic and RTL:** The table is Arabic with four rows, each one short line.
