# 27.13 Errors on encrypted surfaces

**Status:** reachable - `packages/core/src/ambient/scene-codec.ts` exists and the import graph reaches it; `packages/core/tests/designer-config-migrations.test.ts` imports it; not driven in a browser.

A crypto failure is a state, not a crash. These entries fix the codes, the sentences, and what an error may never say.

### ENC-120 One code per failure kind

- **Parent / sub-features:** children ENC-121 (locked), ENC-122 (wrong key), ENC-123 (version)
- **What it does:** Every failure on an encrypted surface maps to one of a closed set of codes, and each code has one sentence and one recovery action.
- **Rules and edge cases:**
  - 1. Codes: `locked`, `wrong_key`, `corrupt`, `unsupported_version`, `missing_device_key`, `quota`, `recovery_required`, `partial`.
  - 2. Each code has exactly one sentence in the catalog and at most one action, which is either retry, unlock, use recovery key or contact support.
  - 3. A failure that fits none of the eight is a defect and is reported as `corrupt` with a local diagnostic, rather than inventing a ninth code.
  - 4. The code travels in the error object and in the API body, so a client branches on the code and never on the message text.
  - 5. The set is closed for release 1, and adding a code requires an entry here.
  - 6. A test asserts that the number of catalog entries for these codes equals eight.
- **Data:** no table.
- **API and events:** error body `{code, message}`; the codes are shared between client and server.
- **UI:** Each code renders its own sentence and action.
- **Repo placement:** `packages/core/src/vault/errors.ts` (new), `apps/web/src/i18n/`.
- **Dependencies:** ENC-005, ENC-006, ENC-031.
- **Acceptance:**
  - [ ] Eight codes exist.
  - [ ] Each has one sentence and at most one action.
  - [ ] Unknown failures map to `corrupt` with a diagnostic.
  - [ ] Clients branch on the code.
  - [ ] The count is asserted by a test.
- **Test plan:** unit test on the mapping, catalog test on the count, manual script (trigger each code).
- **Sources:** our design; `sync-crypto.ts` currently throws generic errors on decrypt failure, and this entry replaces that.
- **Baseline:** `[~]` BUILT: typed errors per module - `VaultCryptoError` (`packages/core/src/private-vault/vault-key.ts:42`), `KeyRingError` (`packages/core/src/private-vault/key-ring.ts:42`), `RecoveryKeyError` (`packages/core/src/private-vault/recovery-key.ts:20`), `ShredError` (`packages/core/src/private-vault/shred.ts:32`), `AtRestError` (`packages/core/src/private-vault/at-rest.ts:33`). NOT BUILT: one shared code set across them.
- **Arabic and RTL:** The eight sentences are authored in Arabic and each fits two lines at 320 px.

### ENC-121 Locked is a state, not an error

- **Parent / sub-features:** children ENC-121.1 (code), ENC-121.2 (UI), ENC-121.3 (no logging as failure)
- **What it does:** A locked vault returns `locked` and renders the unlock surface, and it is not counted as a failure in logs or telemetry.
- **Rules and edge cases:**
  - 1. Any read against a locked vault returns `locked` without touching ciphertext.
  - 2. The interface shows the unlock surface, not a red error, because the state is expected.
  - 3. A `locked` result is not counted in the failure counters from PRM-166, so a normal lock does not look like an incident.
  - 4. A list that contains locked items shows the count of locked items and an unlock action, rather than one error per row.
  - 5. Auto lock (ENC-041) produces the same state and the same surface, so a person cannot tell a timer lock from a manual one.
  - 6. A background sync that hits `locked` pauses and retries when the vault unlocks, without surfacing anything.
- **Data:** no table.
- **API and events:** `locked` code; the sync worker treats it as a pause.
- **UI:** The unlock surface and the list banner.
- **Repo placement:** `apps/web/src/app/(app)/vault/`, `packages/core/src/vault/errors.ts`.
- **Dependencies:** ENC-031, ENC-041, ENC-120.
- **Acceptance:**
  - [ ] Reads return `locked` without decrypting.
  - [ ] The UI shows the unlock surface.
  - [ ] It is not counted as a failure.
  - [ ] Lists show one banner with a count.
  - [ ] Timer and manual locks look the same.
  - [ ] Sync pauses and retries.
- **Test plan:** unit test on the counters, manual script (lock and open a list).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: locked is not a state. `vaultLockedState|lockedAsState` over both trees: 0. Control: `unlockInputAllowed` fires in `packages/core/src/platform-lock/attempts.ts:20`; nearest also `MAX_FAILED_ATTEMPTS = 5` (12).
- **Arabic and RTL:** The banner uses a count with the Arabic plural form and one unlock label.

### ENC-122 A wrong key and a corrupt payload look the same to the person

- **Parent / sub-features:** children ENC-122.1 (one message), ENC-122.2 (local distinction), ENC-122.3 (no oracle)
- **What it does:** A wrong passphrase and a tampered payload both return `wrong_key` with one sentence, while the local diagnostic records which one it was for support.
- **Rules and edge cases:**
  - 1. The person sees one sentence saying the key did not open the data, with the unlock action.
  - 2. The local diagnostic records `auth_tag_mismatch` with the envelope version and the item id, and nothing else.
  - 3. The diagnostic is local only and is never sent automatically, so a remote attacker cannot use it as an oracle.
  - 4. Repeated failures count toward the attempt limit (ENC-044), and a corrupt payload also counts, since the app cannot tell them apart at the person's level.
  - 5. A payload that fails a structural check before decryption returns `corrupt` instead, because that failure is not about the key.
  - 6. The distinction between the two is never exposed in the API body, only in the local log the person can read on the support screen (ENC-109).
- **Data:** local diagnostic log.
- **API and events:** `wrong_key` or `corrupt` only.
- **UI:** One sentence and the unlock action.
- **Repo placement:** `packages/core/src/vault/errors.ts`, `apps/web/src/app/(settings)/support/`.
- **Dependencies:** ENC-005, ENC-044, ENC-109, ENC-120.
- **Acceptance:**
  - [ ] One sentence for both cases.
  - [ ] The diagnostic is local and minimal.
  - [ ] It is never sent automatically.
  - [ ] Both count toward the attempt limit.
  - [ ] Structural failures return `corrupt`.
  - [ ] The API body never distinguishes.
- **Test plan:** unit tests on both paths, manual script (tamper a fixture and read the support screen).
- **Sources:** our design; the distinction matters for support, and the rule that keeps it local follows the same reasoning as ENC-005.
- **Baseline:** `[ ]` NOT BUILT: no shared message for a wrong key and a corrupt payload. Nearest is `VaultCryptoError` (`packages/core/src/private-vault/vault-key.ts:42`).
- **Arabic and RTL:** The single sentence is Arabic and does not use the words key or passphrase separately.

### ENC-123 Unsupported version

- **Parent / sub-features:** children ENC-123.1 (detection), ENC-123.2 (message), ENC-123.3 (downgrade refusal)
- **What it does:** Data written by a newer envelope version is refused with `unsupported_version` and a message that names the app update, rather than being partially parsed.
- **Rules and edge cases:**
  - 1. The version field is read before any other field, and an unknown value stops parsing immediately.
  - 2. The message says the data was written by a newer version of the app and offers the update action.
  - 3. A lower version than the current one is accepted and flagged for migration (ENC-066), not refused.
  - 4. A version that is not an integer, or is negative, is `corrupt` rather than `unsupported_version`.
  - 5. A downgrade attempt, where an old client writes a lower version over newer data, is refused at the write path with the same code.
  - 6. Nothing is deleted or rewritten when a version is refused, so an update recovers the data intact.
- **Data:** no table.
- **API and events:** `unsupported_version` code.
- **UI:** The update message with one action.
- **Repo placement:** `packages/core/src/sync-crypto.ts`, `packages/core/src/vault/errors.ts`.
- **Dependencies:** ENC-006, ENC-066, ENC-120.
- **Acceptance:**
  - [ ] The version is read first.
  - [ ] The message names an update.
  - [ ] Older versions are accepted and flagged.
  - [ ] Non-integer versions are `corrupt`.
  - [ ] Downgrade writes are refused.
  - [ ] Nothing is rewritten on refusal.
- **Test plan:** unit tests per version case, manual script (hand-edit a fixture version).
- **Sources:** our design; the version handling in `packages/core/src/sync-crypto.ts` is the code under change.
- **Baseline:** `[ ]` NOT BUILT: no version error for vault keys. `unsupported version|bad_version` over `packages/core/src/private-vault` and `packages/core/src/vault`: 0, while the same pattern fires elsewhere in the tree, at `packages/core/src/ambient/scene-codec.ts:140` and `packages/core/src/designer/config-migrations.ts:23`. Control: those two hits. Nearest in the vault is `checkParams` (`packages/core/src/private-vault/key-ring.ts:87`), which bounds parameters, not versions.
- **Arabic and RTL:** The update message is one Arabic sentence with a two-word action.

### ENC-124 Missing device key

- **Parent / sub-features:** children ENC-124.1 (when), ENC-124.2 (message), ENC-124.3 (path)
- **What it does:** When the device key is gone, the app returns `missing_device_key` and offers the join or recovery path instead of a dead end.
- **Rules and edge cases:**
  - 1. This happens after a restore that excluded the key, an OS keychain reset, or a device that was revoked (ENC-026).
  - 2. The message says the device is no longer recognized and names the two ways back: approve from another device (ENC-108) or use the recovery key (ENC-061).
  - 3. The app never regenerates a device key silently over an existing account, because a new key with the same identity would break signed requests.
  - 4. A revoked device is told it was revoked, which is a different sentence from a missing key.
  - 5. The path preserves local data that does not need the key, and vault data becomes readable again only after a successful join or recovery.
  - 6. The state is recorded locally so the app does not retry the failing call on every launch.
- **Data:** local state only.
- **API and events:** `missing_device_key` code; join and recovery routes.
- **UI:** A screen with the two paths.
- **Repo placement:** `apps/web/src/app/(setup)/vault/join/`, `packages/core/src/vault/errors.ts`.
- **Dependencies:** ENC-020, ENC-026, ENC-108, ENC-061.
- **Acceptance:**
  - [ ] The message names both paths.
  - [ ] No silent key regeneration.
  - [ ] Revocation has its own sentence.
  - [ ] Non-key data survives.
  - [ ] The state is recorded and not retried each launch.
- **Test plan:** integration test with a cleared key store, manual script (revoke a device and open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no missing-device-key state. Nearest are the pairing states (`packages/core/src/device-discovery/types.ts:78`).
- **Arabic and RTL:** The screen has two Arabic actions, each two words, and the two paths are described in one sentence each.

### ENC-125 Partial failure in a list

- **Parent / sub-features:** children ENC-125.1 (render), ENC-125.2 (count), ENC-125.3 (retry)
- **What it does:** A list where some items fail to decrypt renders the readable items, shows a count of the failed ones, and offers a retry, instead of failing the whole list.
- **Rules and edge cases:**
  - 1. Each item renders independently, and one failure does not blank the list.
  - 2. The failed items are counted and shown as a single row with a retry action, not one row per failure.
  - 3. A failed item never renders a placeholder that looks like content, such as a masked title that could be confused with a real title.
  - 4. A retry re-attempts only the failed ids and merges the results in place.
  - 5. If every item fails, the surface shows the single code from ENC-120 rather than a count of one.
  - 6. The count and the ids of failed items go to the local diagnostic only, never to telemetry.
- **Data:** no table.
- **API and events:** the list route returns per-item results with codes.
- **UI:** The single failed-row summary with retry.
- **Repo placement:** `apps/web/src/app/(app)/vault/`, `packages/core/src/vault/list.ts` (new).
- **Dependencies:** ENC-120, ENC-033, ENC-109.
- **Acceptance:**
  - [ ] Items render independently.
  - [ ] One summary row with a count and retry.
  - [ ] No misleading placeholder.
  - [ ] Retry covers failed ids only.
  - [ ] Total failure shows a single code.
  - [ ] No telemetry for ids.
- **Test plan:** unit test with a mixed fixture, manual script (corrupt one item and open the list).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no partial failure for a list read. Nearest is `nextWriteStep` (`packages/core/src/platform-storage/quota.ts:116`).
- **Arabic and RTL:** The summary row uses a count with the Arabic plural form and one retry label.

### ENC-126 Quota and storage failures

- **Parent / sub-features:** children ENC-126.1 (codes), ENC-126.2 (message), ENC-126.3 (no data loss)
- **What it does:** Running out of local storage or provider quota returns `quota` with a message that says what to free, and no partial write is left behind.
- **Rules and edge cases:**
  - 1. Local storage exhaustion and provider quota exhaustion both return `quota`, with a local field saying which.
  - 2. The message names the largest reclaimable things: rotated backups (ENC-057), the media cache (ENC-077) and the local diagnostic log.
  - 3. A write that fails on quota rolls back entirely, so an item is either stored or not stored.
  - 4. The app never deletes a backup or a cache entry to make room without the person's action, because silent deletion is data loss.
  - 5. A sync that hits provider quota pauses and reports once, and does not retry in a loop.
  - 6. The quota state clears when space is available and the next write succeeds, with no restart required.
- **Data:** local storage stats; no table.
- **API and events:** `quota` code with a `where` field.
- **UI:** A message listing the three reclaimable places with links to their settings.
- **Repo placement:** `apps/web/src/app/(settings)/storage/`, `packages/core/src/vault/errors.ts`.
- **Dependencies:** ENC-057, ENC-077, ENC-120.
- **Acceptance:**
  - [ ] One code with a `where` field.
  - [ ] Three reclaimable places are named.
  - [ ] Writes roll back whole.
  - [ ] Nothing is deleted silently.
  - [ ] Sync pauses and reports once.
  - [ ] Recovery needs no restart.
- **Test plan:** integration test with a filled storage fixture, manual script (fill the cache and write an item).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `isStorageFullError` (`packages/core/src/platform-storage/quota.ts:98`), `QuotaLevel` (16), `preflightWrite` (80).
- **Arabic and RTL:** The message lists three items with links, each label a short Arabic noun.

### ENC-127 The recovery-required state

- **Parent / sub-features:** children ENC-127.1 (when), ENC-127.2 (surface), ENC-127.3 (limits)
- **What it does:** When no unlock method can open the vault, the app enters `recovery_required`, which offers only the recovery key path and says plainly what happens without it.
- **Rules and edge cases:**
  - 1. The state is entered after the attempt limit is exhausted (ENC-044) or when the unlock record is gone while the data remains.
  - 2. The surface offers the recovery key input and nothing else, with no way to skip back to a PIN that cannot work.
  - 3. It states that without the recovery key the vault contents cannot be opened, in one sentence, without hedging.
  - 4. A successful recovery sets a new unlock method in the same flow (ENC-061) and clears the state.
  - 5. The state does not delete anything, and the encrypted data stays until the person chooses to reset the vault (ENC-064).
  - 6. Leaving the state requires either a successful recovery or an explicit reset with a confirmation that names the loss.
- **Data:** local state; `vault_recovery`.
- **API and events:** none.
- **UI:** The recovery surface with one input and one action.
- **Repo placement:** `apps/web/src/app/(setup)/vault/recovery/`, `packages/core/src/vault/errors.ts`.
- **Dependencies:** ENC-044, ENC-061, ENC-064.
- **Acceptance:**
  - [ ] Two entry conditions.
  - [ ] Only the recovery path is offered.
  - [ ] The consequence is stated without hedging.
  - [ ] Success sets a new unlock method.
  - [ ] Nothing is deleted by the state.
  - [ ] Reset needs an explicit confirmation.
- **Test plan:** integration test with an exhausted attempt limit, manual script (enter the state and recover).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no recovery-required state. Nearest are `RecoveryKeyError` (`packages/core/src/private-vault/recovery-key.ts:20`) and `rotateRecoveryKey` (`packages/core/src/private-vault/key-ring.ts:324`).
- **Arabic and RTL:** The consequence sentence is one Arabic line with no condition words that soften it.

### ENC-128 Retrying an encrypted write

- **Parent / sub-features:** children ENC-128.1 (idempotency), ENC-128.2 (no re-encryption), ENC-128.3 (ordering)
- **What it does:** A retried encrypted write is idempotent, does not re-encrypt the same plaintext into a second ciphertext, and cannot land twice.
- **Rules and edge cases:**
  - 1. Each write carries a client-generated id, and the store keeps it, so a retry with the same id is a no-op that returns the stored result.
  - 2. The ciphertext is computed once and reused across retries, so a retry does not produce a second envelope with a new iv.
  - 3. A retry after a timeout checks the store by id before writing again.
  - 4. Two writes with different ids for the same item are two versions in order, and the later one wins per the page editing rule.
  - 5. A retry never re-runs key derivation, since the key is already in memory for the session.
  - 6. The id is stored with the item and is included in the backup, so a restore does not create duplicate ids.
- **Data:** `vault_items.write_id` (new column), unique per item.
- **API and events:** write routes accept `write_id`.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/write.ts` (new).
- **Dependencies:** ENC-032, ENC-004, ENC-050.
- **Acceptance:**
  - [ ] Same id is a no-op.
  - [ ] Ciphertext is reused on retry.
  - [ ] A timeout checks before rewriting.
  - [ ] Different ids are ordered versions.
  - [ ] No re-derivation on retry.
  - [ ] The id is backed up.
- **Test plan:** unit test on the id path, integration test with a forced timeout.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `idempotencyKey` (`packages/core/src/platform-network/network.ts:232`), a stable key reused on every retry of one mutation. NOT BUILT: one for a vault write; nearest `nextWriteStep` (`packages/core/src/platform-storage/quota.ts:116`).
- **Arabic and RTL:** No interface text.

### ENC-129 What an error must never contain

- **Parent / sub-features:** children ENC-129.1 (list), ENC-129.2 (logs), ENC-129.3 (test)
- **What it does:** Error objects, messages and logs on encrypted surfaces are held to a short prohibition list, because an error is the easiest place for key material to escape.
- **Rules and edge cases:**
  - 1. Never in an error: a key, a key fragment, an iv, a salt, a ciphertext, a plaintext value, a passphrase, a PIN, a recovery key, or the length of any of them.
  - 2. Errors may carry: a code, an item id, an envelope version, a timestamp and a non-secret counter.
  - 3. A stack trace never includes an argument value, which is enforced by not passing secrets as arguments to the throwing functions.
  - 4. The diagnostic log is capped at 200 entries and rotates, so it cannot grow into a data store.
  - 5. A test fuzzes the error constructors with secret-shaped strings and asserts that none appear in the serialized output.
  - 6. The rule applies to crash reports too, which are off by default (PRM-058) and redacted when on.
- **Data:** local diagnostic log, capped.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/errors.ts`, tests `packages/core/tests/errors-no-secrets.test.ts` (new).
- **Dependencies:** ENC-017, PRM-058, PRM-078.
- **Acceptance:**
  - [ ] The prohibition list is stated.
  - [ ] The allowed fields are stated.
  - [ ] Secrets are not passed as throwing arguments.
  - [ ] The log is capped and rotates.
  - [ ] The fuzz test exists.
  - [ ] Crash reports are covered.
- **Test plan:** the fuzz test in CI, manual script (trigger each error and inspect the log).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: never-contain rules exist elsewhere - `packages/core/src/design-systems/css.ts:28` and `packages/core/src/export/manifest.ts:75`. NOT BUILT: one for error text; nearest `packages/core/src/logging/scrub.ts`.
- **Arabic and RTL:** No interface text.
