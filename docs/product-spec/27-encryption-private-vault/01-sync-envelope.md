# 27.1 The encrypted sync and backup envelope

**Baseline recheck, 2026-12-05, main 02520e002e:** 1 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/backup/route.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

The envelope is the only container that leaves the device when the user turns on encrypted sync or exports an encrypted backup. It is implemented in `packages/core/src/sync-crypto.ts` and validated by `encryptedSyncEnvelopeSchema`.

**Citation check, 2026-12-02, main d1fefbaea:** 4 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-001 Envelope shape

- **Parent / sub-features:** root of 27.1, children ENC-002 (passphrase), ENC-003 (iterations), ENC-004 (salt and iv), ENC-005 (failure states)
- **What it does:** An encrypted envelope is a small JSON object that carries everything needed to derive the key again on another device: the format version, the KDF name, the iteration count, the cipher name, the salt, the iv, the ciphertext and the export time.
- **Rules and edge cases:**
  - 1. The fields are exactly `encrypted: true`, `v: 1`, `kdf: 'PBKDF2-SHA256'`, `iterations`, `cipher: 'AES-256-GCM'`, `salt`, `iv`, `ciphertext`, `exportedAt`.
  - 2. The schema is strict: an extra field fails validation, so a future field cannot be smuggled in without a version bump.
  - 3. `encrypted: true` is a literal, so a plaintext backup cannot be passed off as an envelope.
  - 4. `exportedAt` is an ISO 8601 string in UTC and is informational only; it is never used in key derivation.
  - 5. The envelope carries no device id, no account id and no host name, so a captured envelope does not identify its owner.
  - 6. `isEncryptedSyncEnvelope` is the only type guard and it uses the same schema, so the guard and the parser cannot drift.
- **Data:** the interface `EncryptedSyncEnvelope` and `encryptedSyncEnvelopeSchema` in `packages/core/src/sync-crypto.ts`; no table.
- **API and events:** `encryptSyncPayload(plaintext, passphrase, { iterations })` returns the envelope; `decryptSyncPayload(envelope, passphrase)` returns the plaintext string.
- **UI:** The backup screen shows `Encrypted with your passphrase` and the KDF name in a details row, so a person can tell an encrypted file from a plain one.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, tests `packages/core/tests/sync-crypto.test.ts` (new), handler `apps/web/src/server/handlers/backup/route.ts` (existing).
- **Dependencies:** ENC-002, ENC-003, ENC-004, ENC-050.
- **Acceptance:**
  - [ ] The schema rejects an extra field.
  - [ ] The guard and the parser use one schema.
  - [ ] The envelope carries no identifier.
  - [ ] `exportedAt` is never used in derivation.
- **Test plan:** unit (round trip, strict schema, identifier absence), handler (export then import), UI (details row), manual script (open an exported file in a text editor and read the fields).
- **Sources:** our design; the shape is read from `packages/core/src/sync-crypto.ts`.
- **Baseline:** `[x]` the envelope, schema and guard exist in `packages/core/src/sync-crypto.ts`.
- **Arabic and RTL:** Field names stay LTR; the details row is translated and the KDF value sits in an LTR code span.

### ENC-002 Passphrase rules

- **Parent / sub-features:** children ENC-002.1 (minimum), ENC-002.2 (no trimming), ENC-002.3 (confirmation)
- **What it does:** The passphrase is required, at least 12 characters by policy (the code refuses only the empty string today), is never trimmed, and is confirmed twice at creation.
- **Rules and edge cases:**
  - 1. The current code throws on an empty passphrase only; the UI policy adds a 12 character minimum marked `proposal`.
  - 2. Leading and trailing spaces are part of the passphrase and are never trimmed, because trimming silently changes the key.
  - 3. A passphrase field is masked, has no autocorrect and no spellcheck, and the paste action is allowed.
  - 4. Confirmation compares the two entries exactly, including spaces and case.
  - 5. A passphrase is never stored, never logged and never sent anywhere; only its derived key is used in memory.
  - 6. Changing a passphrase re-encrypts the payload (ENC-007) instead of storing a second key.
- **Data:** no storage; the value exists only in memory during the call.
- **API and events:** the passphrase is a parameter of `encryptSyncPayload` and `decryptSyncPayload`; no route accepts it in a query string.
- **UI:** Backup dialog with two masked fields, a strength hint that names the rule (`at least 12 characters`) and a note that a lost passphrase cannot be recovered.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, component `apps/web/src/components/PassphraseField.tsx` (new), tests `packages/core/tests/sync-crypto-passphrase.test.ts` (new).
- **Dependencies:** ENC-001, ENC-007.
- **Acceptance:**
  - [ ] Empty is refused by the code and short is refused by the UI policy.
  - [ ] Spaces are preserved.
  - [ ] Confirmation compares exactly.
  - [ ] No route accepts a passphrase in a URL.
- **Test plan:** unit (empty, spaces, unicode), UI (confirmation mismatch), handler (no passphrase in query), manual script (passphrase with a trailing space, decrypt with and without it).
- **Sources:** our design; the empty check is in `deriveAesKey` in `packages/core/src/sync-crypto.ts`.
- **Baseline:** `[~]` the empty check exists; the 12 character policy and the confirmation UI do not.
- **Arabic and RTL:** A passphrase may contain Arabic; the field uses `dir="ltr"` for display but stores the exact code points, and the strength hint is translated.

### ENC-003 Iteration bounds and default

- **Parent / sub-features:** children ENC-003.1 (default), ENC-003.2 (bounds), ENC-003.3 (upgrade)
- **What it does:** The KDF iteration count is stored per envelope, defaults to 210,000, and is bounded between 10,000 and 2,000,000 so a hostile file cannot ask the device to derive for an hour.
- **Rules and edge cases:**
  - 1. `DEFAULT_PBKDF2_ITERATIONS` is 210,000 and is used when the caller passes no override.
  - 2. The schema refuses an iteration count below 10,000 or above 2,000,000 with a validation error, not a silent clamp.
  - 3. A stored count is always used for decryption, never the current default, so an old file opens after the default changes.
  - 4. Raising the default applies to new envelopes only; a re-encryption (ENC-007) is what upgrades an old payload.
  - 5. The UI shows the count in the details row so a support conversation can compare two files.
  - 6. A device that cannot finish the derivation within 5 seconds (`proposal`) shows a progress state instead of appearing frozen.
- **Data:** `iterations` field in the envelope; the constant in `packages/core/src/sync-crypto.ts`.
- **API and events:** `encryptSyncPayload` accepts `{ iterations }`; decryption reads the stored value.
- **UI:** Progress state with the label `Decrypting, this can take a few seconds`.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, tests `packages/core/tests/sync-crypto-iterations.test.ts` (new).
- **Dependencies:** ENC-001, ENC-010.
- **Acceptance:**
  - [ ] Out of range counts are refused.
  - [ ] The stored count is used for decryption.
  - [ ] Raising the default does not break old files.
  - [ ] A slow derivation shows progress.
- **Test plan:** unit (bounds at 9,999 and 2,000,001), handler (decrypt a file made with 10,000), UI (progress state), manual script (edit a file to 5,000,000 and open it).
- **Sources:** our design; the default and bounds are read from `DEFAULT_PBKDF2_ITERATIONS` and `encryptedSyncEnvelopeSchema` in `packages/core/src/sync-crypto.ts`.
- **Baseline:** `[x]` the default and bounds exist in the schema.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/sync-crypto-iterations.test.ts` does not resolve. `encryptSyncPayload` and `DEFAULT_PBKDF2_ITERATIONS` do (`packages/core/src/sync-crypto.ts`), so the code is there and the test the tick rests on is not. The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** The count renders with locale digits and a thousands separator, while the stored value stays a plain integer.

### ENC-004 Salt and iv are fresh on every call

- **Parent / sub-features:** children ENC-004.1 (salt), ENC-004.2 (iv), ENC-004.3 (reuse guard)
- **What it does:** Every encryption draws a new 16 byte salt and a new 12 byte iv from the platform CSPRNG, so the same passphrase and the same payload never produce the same envelope twice.
- **Rules and edge cases:**
  - 1. Salt and iv come from `crypto.getRandomValues`, never from `Math.random` and never from a counter.
  - 2. The salt is base64 of 16 bytes; the schema enforces a minimum of 16 base64 characters, and a test asserts the decoded length is exactly 16.
  - 3. The iv is base64 of 12 bytes, the AES-GCM standard nonce length.
  - 4. A test encrypts the same plaintext twice with the same passphrase and asserts different salt, iv and ciphertext.
  - 5. A decryption never reuses the iv of the envelope it read; a re-encryption draws new values.
  - 6. A runtime without `crypto.getRandomValues` refuses to encrypt with a clear error instead of falling back.
- **Data:** `salt` and `iv` fields in the envelope.
- **API and events:** inside `encryptSyncPayload`.
- **UI:** No field shows the salt or iv to the user; they appear only in the details row for support, truncated.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, tests `packages/core/tests/sync-crypto-random.test.ts` (new).
- **Dependencies:** ENC-001, ENC-015, ENC-016.
- **Acceptance:**
  - [ ] Salt and iv come from the CSPRNG.
  - [ ] Two encryptions differ in all three outputs.
  - [ ] A runtime without a CSPRNG refuses to encrypt.
  - [ ] The decoded lengths are 16 and 12 bytes.
- **Test plan:** unit (two encryptions, length assertions, missing CSPRNG stub), UI (details row), manual script (encrypt twice and diff the files).
- **Sources:** our design; the generation code is in `encryptSyncPayload` in `packages/core/src/sync-crypto.ts`.
- **Baseline:** `[x]` fresh salt and iv per call exist.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/sync-crypto-random.test.ts` does not resolve; `encryptSyncPayload` exists in `packages/core/src/sync-crypto.ts`. The tick rests on a test that is not in the tree. The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** The truncated values in the details row are LTR monospace spans; the row label is translated.

### ENC-005 Wrong passphrase and tampered payload

- **Parent / sub-features:** children ENC-005.1 (single error), ENC-005.2 (no detail), ENC-005.3 (attempt limit)
- **What it does:** A wrong passphrase and a corrupted payload both fail the decryption, and the person sees one sentence with a way to try again. The app does not guess which one it was, because AES-GCM cannot tell without leaking information.
- **Rules and edge cases:**
  - 1. `decryptSyncPayload` throws one error for both cases; the UI shows `Could not open this file. Check your passphrase.`
  - 2. The error never includes the ciphertext, the salt, the iteration count or the library message.
  - 3. A schema failure (bad field, bad version) is reported separately as `This file is not a Learning HUB encrypted backup`, because that is not a secret-dependent fact.
  - 4. Five failed attempts on the same file within ten minutes move the dialog to a 15 minute cool-down with a visible countdown.
  - 5. The cool-down is per device, not per file hash, so renaming the file does not reset it.
  - 6. A successful open after failures clears the counter.
- **Data:** `restore_attempts(device_id, day, count)` device local, migration `072`.
- **API and events:** restore is local; the counter lives in the device database.
- **UI:** Restore dialog with the error sentence, the attempt count remaining and the countdown when in cool-down.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, component `apps/web/src/components/RestoreDialog.tsx` (new), tests `packages/core/tests/sync-crypto-failures.test.ts` (new).
- **Dependencies:** ENC-001, ENC-006, ENC-040.
- **Acceptance:**
  - [ ] One error covers both wrong passphrase and tamper.
  - [ ] The error carries no cryptographic detail.
  - [ ] A schema failure is a distinct message.
  - [ ] Five failures trigger the cool-down.
- **Test plan:** unit (wrong passphrase, flipped byte, bad schema), UI (messages and countdown), manual script (five wrong passphrases).
- **Sources:** our design; the single catch and single message are in `decryptSyncPayload` in `packages/core/src/sync-crypto.ts`.
- **Baseline:** `[x]` the single error exists; `[ ]` no attempt counter.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/components/RestoreDialog.tsx` does not resolve. `decryptSyncPayload` exists (`packages/core/src/admin-export/wrap.ts`); no restore dialog component exists under that name.
- **Arabic and RTL:** The error sentence is authored in Arabic and avoids the word `password` ambiguity by using the same term as the passphrase field.

### ENC-006 Version and algorithm refusal

- **Parent / sub-features:** children ENC-006.1 (version literal), ENC-006.2 (algorithm literal), ENC-006.3 (future file)
- **What it does:** The envelope names its version, KDF and cipher as literals. A file with a different version or algorithm is refused with a message that names the file as newer, instead of being decrypted with the wrong primitive.
- **Rules and edge cases:**
  - 1. `v` is the literal `1`, `kdf` is `'PBKDF2-SHA256'`, `cipher` is `'AES-256-GCM'`; any other value fails the schema.
  - 2. A file whose `v` is 2 is refused with `This backup was made by a newer version of the app` and the app version is shown.
  - 3. The refusal happens before any key derivation, so a hostile file cannot force work.
  - 4. Adding an algorithm is a new version number and a migration note, never a silent switch.
  - 5. A downgrade attempt (a file claiming v1 with a different cipher) is refused by the literal check.
  - 6. The version appears in the details row of the restore dialog.
- **Data:** literals in `encryptedSyncEnvelopeSchema`.
- **API and events:** schema parse before derivation.
- **UI:** Restore dialog error state for a newer file with the app version beside it.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, tests `packages/core/tests/sync-crypto-version.test.ts` (new).
- **Dependencies:** ENC-001, ENC-003.
- **Acceptance:**
  - [ ] Version and algorithm are literals.
  - [ ] A newer file is refused before derivation.
  - [ ] A downgrade attempt is refused.
  - [ ] The version shows in the dialog.
- **Test plan:** unit (v2 file, wrong cipher), UI (error state), manual script (hand-edit the version field).
- **Sources:** our design; the literals are in `encryptedSyncEnvelopeSchema`.
- **Baseline:** `[x]` the literals exist; `[~]` the newer-version message does not distinguish itself today.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/sync-crypto-version.test.ts` does not resolve; `encryptedSyncEnvelopeSchema` exists (`packages/core/src/sync-crypto.ts`). The tick rests on a test that is not in the tree. The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** The newer-version sentence is translated and the app version string stays LTR.

### ENC-007 Changing the passphrase

- **Parent / sub-features:** children ENC-007.1 (re-encrypt), ENC-007.2 (old file), ENC-007.3 (interruption)
- **What it does:** Changing the passphrase decrypts the payload once with the old passphrase and writes a new envelope with a new salt, a new iv and the new passphrase. The old file stays valid until the new one is written.
- **Rules and edge cases:**
  - 1. The operation requires both passphrases and verifies the old one by decryption, not by a stored hash.
  - 2. The new envelope is written to a temporary name, verified by decrypting it once, then renamed over the old file.
  - 3. An interruption before the rename leaves the old file intact and the temporary file is cleaned on next start.
  - 4. The old envelope is not kept after a successful rename, because keeping it would keep the old passphrase useful.
  - 5. A changed passphrase never changes the payload content or its ordering; a byte comparison after decrypt shows identical JSON.
  - 6. The operation is local and needs no network.
- **Data:** no table; two files on disk during the operation.
- **API and events:** local action in the backup screen.
- **UI:** `Change passphrase` in the backup screen with two fields and a progress state during re-encryption.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, component `apps/web/src/components/ChangePassphraseDialog.tsx` (new), tests `packages/core/tests/sync-crypto-reencrypt.test.ts` (new).
- **Dependencies:** ENC-002, ENC-004, ENC-050.
- **Acceptance:**
  - [ ] The old passphrase is verified by decryption.
  - [ ] The new file is verified before the rename.
  - [ ] An interruption leaves the old file usable.
  - [ ] The payload is byte-identical after decryption.
- **Test plan:** unit (round trip through a change), fault injection (fail the rename), UI (progress state), manual script (change, then open with old and new).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-ring.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no passphrase change path.
- **Arabic and RTL:** The two fields are masked and LTR; the progress sentence is translated and states that the old file is still usable until the new one is written.

### ENC-008 Envelope in transit

- **Parent / sub-features:** children ENC-008.1 (TLS), ENC-008.2 (no 0-RTT for new content), ENC-008.3 (offline queue)
- **What it does:** An envelope travels over TLS 1.3 to the configured provider. Newly composed content is never sent as 0-RTT data, and a queued upload from an offline session waits for a full handshake.
- **Rules and edge cases:**
  - 1. The sync client requires `https` and refuses a plain `http` base URL with `insecure_transport`.
  - 2. A resumed session may carry a retry of an already sent envelope, but a new envelope waits for a full handshake, because 0-RTT data is not forward secret.
  - 3. The offline queue stores the envelope, never the passphrase and never the plaintext.
  - 4. A queued envelope is dropped when the local database is wiped, and the queue is emptied on sign-out.
  - 5. A provider that answers with a redirect is refused rather than followed, so an envelope cannot be redirected to another host.
  - 6. The client records the transport state (`direct`, `resumed`) in the sync log line for support, without the URL.
- **Data:** `sync_log(id, at, state, bytes, envelope_version)` device local, migration `073`.
- **API and events:** `executeCloudSync` in `packages/db/src/cloud-sync.ts` is the entry point.
- **UI:** Sync status line `Last sent 3 minutes ago` with a details view listing transport state per attempt.
- **Repo placement:** db `packages/db/src/cloud-sync.ts`, core `packages/core/src/permissions/transport-policy.ts` (new), tests `packages/db/tests/cloud-sync-transport.test.ts` (new).
- **Dependencies:** ENC-001, PRM-050, 12.
- **Acceptance:**
  - [ ] Plain http is refused.
  - [ ] New envelopes are not sent as 0-RTT.
  - [ ] The queue holds envelopes only.
  - [ ] Redirects are refused.
- **Test plan:** unit (transport policy), handler (http base URL refused), UI (status line), manual script (go offline, compose, reconnect).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 4.2 states that 0-RTT data is not forward secret, which is the reason for rule 2. The research file is provisional and used as a standards reference only.
- **Baseline:** `[~]` `executeCloudSync` exists in `packages/db/src/cloud-sync.ts`; there is no transport policy or sync log.
- **Arabic and RTL:** The status line uses a relative time from 13 and mirrors; the transport state words are translated with the code kept in an LTR span.

### ENC-009 Upgrading an old envelope

- **Parent / sub-features:** parent ENC-001; children ENC-006 (refusal), ENC-003 (iterations)
- **What it does:** A reader accepts every envelope version it knows and a writer only ever produces the current one, so an old envelope is upgraded by rewriting it on the next save.
- **Rules and edge cases:**
  - 1. The reader keeps a table of supported versions with their parsing and key derivation rules, and an envelope is parsed by the version it declares, not the current one.
  - 2. The writer always emits the current version, so any save of an old record upgrades it.
  - 3. Upgrade on save is silent to the person, and the sync record's `updated_at` moves with it.
  - 4. A downgrade is never offered, because writing an older envelope would weaken a record that was already stronger.
  - 5. An envelope whose declared version is newer than the app is refused with `envelope_too_new` and the app tells the person to update, rather than guessing at the format.
  - 6. A test asserts that a version 1 envelope opens, and that saving it writes the current version.
- **Data:** `version` field on the envelope; a supported-versions table in code.
- **API and events:** error `envelope_too_new`.
- **UI:** The update prompt when a newer envelope is met.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (verified), tests `packages/core/tests/sync-crypto.test.ts` (verified area).
- **Dependencies:** ENC-001, ENC-003, ENC-006.
- **Acceptance:**
  - [ ] The reader parses by declared version.
  - [ ] The writer emits the current version.
  - [ ] Upgrade on save is silent.
  - [ ] No downgrade path exists.
  - [ ] A newer version is refused by name.
  - [ ] The old-envelope test exists.
- **Test plan:** unit test with a stored version 1 fixture, manual script opening an old backup.
- **Sources:** our design; `packages/core/src/sync-crypto.ts` holds the current single version (verified).
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` validates one version and has no upgrade path (verified).
- **Arabic and RTL:** no direction-specific behavior.
