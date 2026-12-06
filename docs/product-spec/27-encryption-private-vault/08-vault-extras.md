# 27.8 Vault extras: codes, files, import

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/settings/storage/page.tsx` exists and the import graph reaches it; `apps/web/tests/storage.test.ts` imports it; not driven in a browser.

These entries extend the vault from 27.4 with the item types a learner actually needs, and with the import path that most people use first, which is a CSV from a password manager.

### ENC-070 TOTP secrets and code generation

- **Parent / sub-features:** children ENC-070.1 (secret storage), ENC-070.2 (code), ENC-070.3 (clock)
- **What it does:** A login item can hold a one-time-code secret. The vault shows the current six digit code with a countdown, and the secret is stored encrypted like every other field.
- **Rules and edge cases:**
  - 1. The secret is stored as base32 text and validated on save; an invalid base32 string is refused with `invalid_totp_secret`.
  - 2. The code is computed on the device with HMAC-SHA1 over the time step, 30 seconds, 6 digits, matching the common default; SHA-256 and 8 digits are supported when the secret's issuer requires them.
  - 3. The countdown is computed from the device clock and the code is recomputed at the step boundary, not on a one second timer that drifts.
  - 4. A device clock more than 30 seconds off produces codes that fail elsewhere; the vault shows a warning when the platform reports an unsynchronized clock, and says nothing when it cannot tell.
  - 5. The code is never logged, never in the access log and never copied automatically; copying is the explicit action from ENC-035.
  - 6. A code is masked until the item is opened, so a shoulder surfer does not read it from the list.
- **Data:** field `totp` inside the encrypted `fields_blob` from ENC-030; no new column.
- **API and events:** core `packages/core/src/vault/totp.ts` (new).
- **UI:** Code row with the six digits, a progress ring and a copy action; masked in the list view.
- **Repo placement:** core `packages/core/src/vault/totp.ts` (new), tests `packages/core/tests/vault-totp.test.ts` (new), component `apps/web/src/components/VaultTotp.tsx` (new).
- **Dependencies:** ENC-030, ENC-034, ENC-035.
- **Acceptance:**
  - [ ] Invalid base32 is refused.
  - [ ] The default is SHA-1, 30 seconds, 6 digits.
  - [ ] The code recomputes at the step boundary.
  - [ ] The code never reaches a log.
- **Test plan:** unit (known vectors for SHA-1 and SHA-256, boundary timing), UI (masked and open states), manual script (compare a code with the issuer's own app).
- **Sources:** our design; `hmacSha256` exists in `packages/core/src/crypto-sync.ts` and the HMAC-SHA1 variant is added beside it in the same module.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/VaultTotpCode.tsx`, `packages/core/src/vault-items/totp.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no TOTP module. `\btotp\b|TOTP` over `packages/core/src` and `apps/web/src`: 0 files. Nearest are `decodeShareString` (`packages/core/src/share/index.ts:68`) and the base64url codecs beside it.
- **Arabic and RTL:** The six digits are LTR and grouped as three and three; the countdown ring is direction neutral and the label is translated.

### ENC-071 Encrypted file attachments in the vault

- **Parent / sub-features:** children ENC-071.1 (upload), ENC-071.2 (encrypt), ENC-071.3 (open)
- **What it does:** A vault item can hold one attachment, such as a scanned document or a recovery key image, encrypted with the vault data key.
- **Rules and edge cases:**
  - 1. One attachment per item, capped at 5 MiB (`proposal`), with the type allowlist from PRM-073 (PNG, JPEG, PDF).
  - 2. The file is encrypted with AES-256-GCM under the data key with the item id as additional data, and the iv is stored beside the blob.
  - 3. The decrypted file is written to a temporary location only when the person opens it, and deleted when the viewer closes.
  - 4. A temporary file is also deleted on app start, so a crash does not leave a plaintext copy.
  - 5. The attachment never enters the media cache (ENC-080) and never appears in the file picker for other features.
  - 6. Deleting the item deletes its blob in the same transaction.
- **Data:** `vault_attachments(item_id, blob, iv, mime, byte_size, created_at)`, migration `102`.
- **API and events:** local only.
- **UI:** Attachment row with the file name, size and an open action; a warning that opening writes a temporary file.
- **Repo placement:** core `packages/core/src/vault/attachments.ts` (new), component `apps/web/src/components/VaultAttachment.tsx` (new), tests `packages/core/tests/vault-attachments.test.ts` (new).
- **Dependencies:** ENC-032, ENC-073, ENC-030.
- **Acceptance:**
  - [ ] The size and type caps are enforced.
  - [ ] The blob is bound to its item id.
  - [ ] The temporary file is deleted on close and on start.
  - [ ] The attachment never enters the media cache.
- **Test plan:** unit (encrypt and decrypt, wrong item id fails), UI (open and close), manual script (kill the app with an open attachment and restart).
- **Sources:** our design; the upload allowlist and sniffing rules come from PRM-073.
- **Baseline:** `[~]` BUILT: stored attachments - `GET`/`DELETE`/`PATCH` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:15`, 45, 56), `ImageStore` (`apps/web/src/server/storage.ts:39`), `mimeForName` and `embedKindForName` (`packages/core/src/vault/mime.ts:42`, 47).
- **Arabic and RTL:** File names may be Arabic and render in their own direction; the size uses locale digits and a translated unit.

### ENC-072 Encrypted title index for the vault

- **Parent / sub-features:** children ENC-072.1 (index), ENC-072.2 (locked read), ENC-072.3 (rebuild)
- **What it does:** Item titles are stored with a keyed index entry, so the vault can sort and filter by title without decrypting every item, and the index reveals nothing to a file reader without the key.
- **Rules and edge cases:**
  - 1. The index entry is an HMAC of the normalized title under a key derived from the data key, stored with the item.
  - 2. Normalization is the same as ENC-033: trim, lowercase, diacritic folding for Arabic, and collapse of repeated spaces.
  - 3. Sorting and prefix filtering use the index; full-text search inside items still requires unlock (ENC-033).
  - 4. The index is rebuilt on unlock if the stored count differs from the item count, which heals a partial write.
  - 5. A title change rewrites the index entry in the same transaction as the title.
  - 6. The index key is derived, never stored, so a copied database without the unlock secret has no usable index.
- **Data:** `vault_items.title_index blob`, migration `103`.
- **API and events:** core `packages/core/src/vault/index.ts` (new).
- **UI:** The list can sort by title while locked, because sorting uses the index.
- **Repo placement:** core `packages/core/src/vault/index.ts` (new), tests `packages/core/tests/vault-title-index.test.ts` (new).
- **Dependencies:** ENC-030, ENC-033, ENC-011.
- **Acceptance:**
  - [ ] The index is an HMAC under a derived key.
  - [ ] Normalization matches search.
  - [ ] A rebuild heals a partial write.
  - [ ] A copied database has no usable index.
- **Test plan:** unit (normalization, rebuild, key derivation), db test (index is not plaintext), UI (sort while locked), manual script (copy the database and inspect the column).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no encrypted title index; `titleIndex|encryptedIndex` over `packages/core/src` and `apps/web/src`: 0. Control: `layoutPagePaths` and `safeSegment` fire in `packages/core/src/vault/paths.ts:90`, 27, and names build page paths as they are.
- **Arabic and RTL:** The Arabic normalization table is shared with PRM-034 and ENC-033, so a title sorts the same way it is found.

### ENC-073 Enrolling a second device

- **Parent / sub-features:** children ENC-073.1 (approval), ENC-073.2 (code), ENC-073.3 (expiry)
- **What it does:** A second device joins the vault by showing a code that an already enrolled device approves. The data key is transferred wrapped, never in clear.
- **Rules and edge cases:**
  - 1. The new device shows a six digit code and a QR payload containing its public key and a one-time id.
  - 2. The approving device must be unlocked; it confirms the code and the new device's fingerprint before approving.
  - 3. Approval wraps the data key to the new device's public key with a sealed box, so the transfer needs no shared secret.
  - 4. The code expires after 2 minutes and after three failed approvals.
  - 5. The approving device records the enrollment in its access log, and the new device records the same event with the approving device's fingerprint.
  - 6. A device can be enrolled only when the vault is unlocked on the approver; a locked approver shows a prompt to unlock first.
- **Data:** `device_enrollments(id, code_hash, new_pub_key, created_at, approved_at, expires_at)`, migration `104`.
- **API and events:** local between devices; no server involvement in the key transfer.
- **UI:** New device screen with the code and QR; approver screen with the code entry, the fingerprint and the approve action.
- **Repo placement:** core `packages/core/src/vault/enrollment.ts` (new), component `apps/web/src/components/DeviceEnroll.tsx` (new), tests `packages/core/tests/vault-enrollment.test.ts` (new).
- **Dependencies:** ENC-032, ENC-027, ENC-028.
- **Acceptance:**
  - [ ] The data key is transferred wrapped.
  - [ ] The approver must be unlocked.
  - [ ] The code expires after 2 minutes or three failures.
  - [ ] Both sides log the event.
- **Test plan:** unit (code expiry, wrap and unwrap), UI (two screens), manual script (enroll a phone from a laptop).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 9 records the sealed box construction and its anonymity property, which is why the transfer carries no sender identity.
- **Baseline:** `[~]` BUILT: `pairing-code`, `pairing-session`, `pairing-exchange`, `discovery-registry` (`packages/core/src/device-discovery/`), `apps/web/src/server/handlers/devices/pairing/route.ts`.
- **Arabic and RTL:** The code is six digits in LTR groups; the QR screen is centered and the fingerprint is LTR monospace.

### ENC-074 Importing from a password manager CSV

- **Parent / sub-features:** children ENC-074.1 (mapping), ENC-074.2 (validation), ENC-074.3 (cleanup)
- **What it does:** A person can import a CSV export from a password manager, map its columns once, review the rows, and import them into the vault. The source file is never uploaded.
- **Rules and edge cases:**
  - 1. The importer reads the header row and proposes a mapping to `title`, `username`, `password`, `url`, `notes`, which the person can change per column.
  - 2. A row missing a title is refused and listed with its line number; a row with a title but no password is imported as a note.
  - 3. Each row is validated with ENC-034 before it is written, and the review screen shows the count that will import and the count that will be skipped with reasons.
  - 4. The import runs in one transaction; a failure writes nothing.
  - 5. After a successful import the screen offers to delete the source file, and says plainly that the file still exists outside the app until it is deleted.
  - 6. The imported rows are logged as `item_created` with `source: csv` in the access log, never with values.
- **Data:** no new table; items in `vault_items`.
- **API and events:** local only.
- **UI:** Three steps: choose file, map columns, review and import, then the cleanup prompt.
- **Repo placement:** core `packages/core/src/vault/import-csv.ts` (new), component `apps/web/src/components/VaultCsvImport.tsx` (new), tests `packages/core/tests/vault-import.test.ts` (new).
- **Dependencies:** ENC-030, ENC-034, ENC-036.
- **Acceptance:**
  - [ ] The file is never uploaded.
  - [ ] The mapping is editable per column.
  - [ ] Refused rows are listed with line numbers.
  - [ ] The import is one transaction.
- **Test plan:** unit (mapping, row validation, transaction), UI (three steps), manual script (import a 50 row fixture).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/VaultCsvImport.tsx`, `packages/core/src/vault-items/csv-import.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no password-manager CSV import; `bitwarden|lastpass|1password|csvImport` over both trees: 0. Control: `planVaultImport` fires in `packages/core/src/vault/import.ts:204`, which imports vault documents.
- **Arabic and RTL:** Arabic titles and notes import as UTF-8 and keep their direction; the preview table mirrors and the line numbers stay LTR.

### ENC-075 A self-expiring note

- **Parent / sub-features:** children ENC-075.1 (expiry), ENC-075.2 (read once), ENC-075.3 (honest limits)
- **What it does:** A note can be marked to delete itself after a date or after the first open. The vault says what that does and does not guarantee.
- **Rules and edge cases:**
  - 1. Expiry is a date and time, or `after first open`; both are stored with the item.
  - 2. An expired item is deleted at the next unlock, and its title disappears from the list at the same moment.
  - 3. A read-once item is deleted when the person closes it, not when it is opened, so a mis-click does not destroy it.
  - 4. The dialog states that a screenshot or a copy made before deletion is not affected.
  - 5. An exported vault file made before the expiry keeps the item; the dialog says so.
  - 6. Deletion uses the item delete path from ENC-039, so no trash copy remains.
- **Data:** `vault_items.expires_at`, `vault_items.delete_after_read boolean`, migration `105`.
- **API and events:** local only.
- **UI:** Expiry control in the item form with the two modes and the limit sentence.
- **Repo placement:** core `packages/core/src/vault/expiry.ts` (new), component `apps/web/src/components/VaultItemForm.tsx` (new).
- **Dependencies:** ENC-030, ENC-039.
- **Acceptance:**
  - [ ] Expired items are deleted at the next unlock.
  - [ ] Read-once deletes on close.
  - [ ] The limit sentence is present.
  - [ ] No trash copy remains.
- **Test plan:** unit (expiry evaluation), UI (two modes), manual script (create a read-once note and close it).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/PrivateVaultStudio.tsx`, `apps/web/src/components/VaultExpiryField.tsx`, `apps/web/src/lib/private-vault-controller.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: nearest are `runShred` (`packages/core/src/private-vault/shred.ts:59`) and the vault file `DELETE` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:45`).
- **Arabic and RTL:** The date uses the locale calendar and the limit sentence is authored in Arabic.

### ENC-076 Quick lock

- **Parent / sub-features:** children ENC-076.1 (shortcut), ENC-076.2 (menu action), ENC-076.3 (effect)
- **What it does:** One keyboard shortcut and one menu action lock the vault immediately from anywhere in the app, without waiting for the timer.
- **Rules and edge cases:**
  - 1. The shortcut is `Ctrl+Shift+L` on Windows and Linux and `Cmd+Shift+L` on macOS, and it is shown in the menu item.
  - 2. The menu item lives in the account menu and in the vault header.
  - 3. Locking clears the data key, the search index and the clipboard if it still holds a copied vault value (ENC-035).
  - 4. Locking while a vault form is open discards unsaved field values and warns once before the first time it happens.
  - 5. The action works from any route, including settings.
  - 6. A platform that reserves the shortcut shows the menu action only and says the shortcut is unavailable.
- **Data:** no table.
- **API and events:** local.
- **UI:** Account menu item `Lock now` and a vault header lock icon.
- **Repo placement:** core `packages/core/src/vault/session.ts`, component `apps/web/src/components/AccountMenu.tsx` (new), tests `apps/web/tests/vault-quick-lock.test.ts` (new).
- **Dependencies:** ENC-031, ENC-041, ENC-035.
- **Acceptance:**
  - [ ] The shortcut and the menu action both lock.
  - [ ] The clipboard is cleared when it holds a vault value.
  - [ ] An open form warns once.
  - [ ] The action works from any route.
- **Test plan:** unit (lock effects), UI (menu and shortcut), manual script (lock from a settings page).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `RelockSettings` and `DEFAULT_RELOCK` (`packages/core/src/private-vault/relock.ts:14`, 20), `IDLE_DEFAULT_MS` (7), `BACKGROUND_DEFAULT_MS` (10), `PICKER_HOLD_MS` (11).
- **Arabic and RTL:** The shortcut keys are LTR; the menu item is translated and the icon sits at the trailing edge in RTL.

### ENC-077 Encrypted media cache

- **Parent / sub-features:** children ENC-077.1 (scope), ENC-077.2 (encryption), ENC-077.3 (eviction)
- **What it does:** Audio and images downloaded for offline study are stored in an encrypted cache keyed by the vault data key when the vault is enabled, so a copied cache folder is not readable.
- **Rules and edge cases:**
  - 1. The cache holds only content the person downloaded; nothing is prefetched in the background.
  - 2. Each file is encrypted with the data key and its own iv, with the content id as additional data.
  - 3. Reading a file decrypts to memory and plays from memory where the platform allows; otherwise it writes a temporary file that is deleted on close (ENC-071).
  - 4. The cache is capped at 1 GiB (`proposal`) and evicts the least recently used file first, and the settings page shows the current size.
  - 5. Clearing the cache deletes the files and keeps the download list, so a person can re-download.
  - 6. A cache file whose item no longer exists is deleted at the next start.
- **Data:** `media_cache(content_id, blob, iv, byte_size, last_used_at)`, migration `106`.
- **API and events:** local.
- **UI:** Settings, Storage: cache size, clear action and the per-item download state.
- **Repo placement:** core `packages/core/src/vault/media-cache.ts` (new), page `apps/web/app/settings/storage/page.tsx` (new), tests `packages/core/tests/vault-media-cache.test.ts` (new).
- **Dependencies:** ENC-032, ENC-071, ENC-057.
- **Acceptance:**
  - [ ] Nothing is prefetched.
  - [ ] Each file is encrypted with its own iv and bound to its content id.
  - [ ] The cap and LRU eviction work.
  - [ ] Orphaned files are deleted at start.
- **Test plan:** unit (encrypt and decrypt, eviction order), UI (size and clear), manual script (download three files, clear the cache).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no encrypted media cache. Nearest is `DbImageStore` (`apps/web/src/server/storage.ts:67`), which stores an image without a key.
- **Arabic and RTL:** The size uses locale digits and a translated unit; the clear action label sits at the leading edge in RTL.

### ENC-078 Vault sync is opt-in and stays encrypted

- **Parent / sub-features:** children ENC-078.1 (opt-in), ENC-078.2 (what travels), ENC-078.3 (states)
- **What it does:** A person can choose to sync the vault between their own devices. Only ciphertext and wrapped keys travel, and the provider never sees a plaintext field.
- **Rules and edge cases:**
  - 1. Vault sync is off by default and separate from database sync; turning on database sync does not turn on vault sync.
  - 2. What travels: item ids, kinds, title index entries, ciphertext blobs, wrapped keys per unlock path, and timestamps.
  - 3. What never travels: the unlock secret, the data key in clear, the recovery key, and any plaintext title.
  - 4. A device that has not been enrolled (ENC-073) cannot decrypt what it downloads, and the UI says `This device is not enrolled` instead of showing an empty vault.
  - 5. A conflict between two devices is resolved per item by the later `updated_at`, with the losing version kept for 7 days in a local recovery folder (`proposal`).
  - 6. Turning vault sync off stops uploads and keeps local items; it does not delete remote blobs, and the dialog offers to.
- **Data:** `vault_sync_state(enabled, last_push_at, last_pull_at)` device local, migration `107`.
- **API and events:** reuses the sync transport from ENC-008.
- **UI:** Settings, Sync: a separate `Vault` switch with the state and the enrollment state.
- **Repo placement:** core `packages/core/src/vault/sync.ts` (new), handler `apps/web/src/server/handlers/backup/route.ts` (existing), tests `packages/core/tests/vault-sync.test.ts` (new).
- **Dependencies:** ENC-008, ENC-073, ENC-058.
- **Acceptance:**
  - [ ] Vault sync is separate from database sync and off by default.
  - [ ] No plaintext title or secret travels.
  - [ ] An unenrolled device says so.
  - [ ] Conflicts keep the losing version locally.
- **Test plan:** unit (payload contents), handler (sync round trip with two devices), UI (switch states), manual script (sync, then open on an unenrolled device).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: encryption of a sync payload - `packages/core/src/sync-crypto.ts` (`DEFAULT_PBKDF2_ITERATIONS` 19), transport in `packages/core/src/local-sync/`. NOT BUILT: a setting that turns sync on or off.
- **Arabic and RTL:** The state sentence is translated; the enrollment state word sits beside the switch and keeps the switch at the trailing edge.

### ENC-079 Key material in the browser build

- **Parent / sub-features:** children ENC-079.1 (memory), ENC-079.2 (tab close), ENC-079.3 (honest limit)
- **What it does:** In the browser build the data key lives in a module-scoped variable and is never written to localStorage, sessionStorage, IndexedDB or a cookie.
- **Rules and edge cases:**
  - 1. A lint rule bans the vault key type from being passed to any storage API.
  - 2. Closing the tab loses the key, so the next visit starts locked; that is the intended behavior and the UI does not try to restore it.
  - 3. A service worker never receives the key; the worker handles sync payloads only.
  - 4. The key is not placed in a URL, a postMessage payload or a BroadcastChannel message.
  - 5. A reload during an unlock shows the lock screen again and the attempt counter is unchanged.
  - 6. The security page states that a browser extension with page access can read memory, which is the honest limit from ENC-015.
- **Data:** no table.
- **API and events:** local.
- **UI:** The lock screen after a reload, with no `Restoring session` state, because there is nothing to restore.
- **Repo placement:** core `packages/core/src/vault/session.ts`, tests `apps/web/tests/vault-browser-key.test.ts` (new), lint config.
- **Dependencies:** ENC-015, ENC-031, ENC-068.
- **Acceptance:**
  - [ ] The key never reaches a storage API.
  - [ ] A reload returns to the lock screen.
  - [ ] The service worker never receives the key.
  - [ ] The extension limit is stated.
- **Test plan:** unit (storage spy), lint dry run, UI (reload), manual script (inspect storage in devtools while unlocked).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 7 records that WebCrypto places no requirement on how key material is stored, which is why this is a rule we enforce rather than a property we assume.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no statement about key material in the browser build. Nearest is `deriveKek` (`packages/core/src/private-vault/key-ring.ts:93`): the PBKDF2 material is imported non-extractable and the KEK derived non-extractable.
- **Arabic and RTL:** The security sentence is translated and the lock screen after reload is the same component as ENC-031.
