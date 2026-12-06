# 27.25 Finding things in a vault the service cannot read

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

The service stores ciphertext, so it cannot search. These entries cover how a person searches their own vault, what the index leaks, and what search refuses to do.

### ENC-240 What search is allowed to see

- **Parent / sub-features:** children ENC-241 (local index), ENC-242 (tokens), ENC-244 (leakage)
- **What it does:** Search runs on the device against decrypted or locally indexed content, and the service receives queries only in the two forms this section permits.
- **Rules and edge cases:**
  - 1. Plain query text never reaches the service in any form, not in a URL, a header, a metric label or an error report.
  - 2. The service may receive a blind token (ENC-242) or a request for an opaque index segment id, and nothing else about the query.
  - 3. Search results are assembled on the device from decrypted records, so the result list itself is not visible to the service.
  - 4. A server-side fallback that would decrypt on the server does not exist, and the client has no code path that sends a vault key to the service.
  - 5. Crash reports strip the query and the result count, because a count plus a timestamp narrows what was searched.
  - 6. A test asserts that no outbound request in a search session carries the query string.
- **Data:** no server table holds a query; `search_sessions` (new, device local): `id`, `started_at`, `query_hash` (device only).
- **API and events:** `POST /api/vault/index/segment` returns an opaque segment by id; no query field accepted.
- **UI:** The search field in the vault, with no network indicator because nothing is sent.
- **Repo placement:** `packages/core/src/vault/search.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-020, ENC-050, ENC-064.
- **Acceptance:**
  - [ ] Query text never leaves the device.
  - [ ] Only tokens or segment ids go out.
  - [ ] Results are assembled locally.
  - [ ] No server decrypt path.
  - [ ] Crash reports strip the query.
  - [ ] The outbound test exists.
- **Test plan:** unit test over a fake transport asserting no query field, a manual proxy check of a search session.
- **Sources:** our design; `research/encryption-local-first-E1.md` (ideas only, provisional).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/search-index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no vault search exists. The primitives a token would use are there: `packages/core/src/crypto-sync.ts:81` `hmacSha256`, `:104` `toHex` and `:122` `constantTimeEqual`.
- **Arabic and RTL:** The search field is right-aligned, and matching folds alef variants and taa marbuta as described in ENC-241.

### ENC-241 The index is built on the device

- **Parent / sub-features:** parent ENC-240; children ENC-242 (tokens), ENC-248 (failure)
- **What it does:** The device keeps its own index of the words in the vault, and it is built from decrypted content at the moment the content is available.
- **Rules and edge cases:**
  - 1. The index is built incrementally as records are created or decrypted, so the first search after a fresh sign-in does not wait for a full rebuild.
  - 2. A full rebuild is available in settings and reports progress; it reads only records the device can already decrypt.
  - 3. The index stores normalized terms with the record id and a field tag (`title`, `body`, `tag`), so a title match can rank above a body match.
  - 4. Normalization folds case, strips diacritics, folds alef variants, taa marbuta and yaa, and maps Arabic-Indic digits to Western digits for matching only.
  - 5. The index file is encrypted with the device key (ENC-020), so a copy of the file without the key is not a word list.
  - 6. A test asserts that a record written while offline is searchable after the app restarts, without a rebuild.
- **Data:** device-local index: `term`, `record_id`, `field`, `positions`; file encrypted with the device key.
- **API and events:** none.
- **UI:** Settings shows index size, last rebuild and a rebuild action with progress.
- **Repo placement:** `packages/core/src/vault/search-index.ts` (new), tests `packages/core/tests/vault-search-index.test.ts` (new).
- **Dependencies:** ENC-020, ENC-240, ENC-050.
- **Acceptance:**
  - [ ] The index builds incrementally.
  - [ ] Rebuild is manual and reports progress.
  - [ ] Terms carry a field tag.
  - [ ] Four normalization steps are implemented.
  - [ ] The index file is encrypted.
  - [ ] The offline restart test exists.
- **Test plan:** unit tests for normalization and incremental add, manual script with a 10,000 record vault to time the rebuild.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/search-index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing builds an index on any device; no index module exists in `packages/core/src`.
- **Arabic and RTL:** Normalization is the direction-sensitive part and is tested with alef, taa marbuta, yaa and Arabic-Indic digit cases.

### ENC-242 Blind tokens for a server-assisted lookup

- **Parent / sub-features:** parent ENC-240; children ENC-243 (key), ENC-244 (leakage)
- **What it does:** When a device needs the service to locate ciphertext it does not hold, it sends a keyed token for the term instead of the term.
- **Rules and edge cases:**
  - 1. The token is an HMAC over the normalized term and the field tag, keyed by a search key derived on the device, truncated to 16 bytes and base64url encoded.
  - 2. The derivation uses HKDF over the vault key with info `lh-search-v1`, so the search key is separate from the content key.
  - 3. Tokens are per vault, so the same word in two vaults produces different tokens and cannot be joined across vaults.
  - 4. The service stores a token list per record at write time, and a lookup returns record ids in a shuffled order.
  - 5. The service does not log tokens at request level, because a logged token plus a known word is an equality test.
  - 6. A test asserts that the same word in two vaults yields different tokens.
- **Data:** `vault_index_tokens` (new): `record_id`, `token`, `field`, `vault_id`; unique on `(vault_id, record_id, token, field)`.
- **API and events:** `POST /api/vault/tokens/lookup` with a token array, returns record ids only.
- **UI:** none directly; it backs search results the device does not hold yet.
- **Repo placement:** `packages/core/src/vault/search-tokens.ts` (new), `apps/web/src/server/handlers/vault/tokens/route.ts` (new).
- **Dependencies:** ENC-243, ENC-240.
- **Acceptance:**
  - [ ] The token is HMAC over term and field.
  - [ ] Truncation is 16 bytes.
  - [ ] Derivation uses HKDF with `lh-search-v1`.
  - [ ] Tokens are per vault.
  - [ ] Lookups return ids in shuffled order.
  - [ ] The two-vault test exists.
- **Test plan:** unit tests for derivation and determinism, handler test for shuffle and id-only response.
- **Sources:** our design; `packages/core/src/crypto-sync.ts` (verified, hmacSha256 and toBase64Url) for the primitives.
- **Baseline:** `[~]` the token primitives exist (`crypto-sync.ts:81,111,122`) and no token index does.
- **Arabic and RTL:** Normalization before hashing follows ENC-241, so a query typed with alef hamza matches a record typed with bare alef.

### ENC-243 The search key and what rotating it costs

- **Parent / sub-features:** parent ENC-242; children ENC-247 (deletion)
- **What it does:** The search key rotates on the vault's rotation schedule, and a rotation requires rewriting every token, which the client does lazily.
- **Rules and edge cases:**
  - 1. The token row stores a `key_epoch`; a lookup sends the epoch and the service matches only rows with that epoch.
  - 2. After rotation, a record with old-epoch tokens is found by the device from its local index, and its tokens are rewritten the next time the device writes it.
  - 3. A lookup with an epoch that no rows carry returns empty rather than falling back to an older epoch, because a fallback would defeat the rotation.
  - 4. Rotation is triggered by the same event as content key rotation (ENC-088), not on an independent schedule.
  - 5. Old-epoch tokens are deleted after 90 days, stated as a proposal, so a forgotten record does not keep a stale index forever.
  - 6. A test asserts that a lookup with the new epoch does not match rows still on the old epoch.
- **Data:** `key_epoch` on `vault_index_tokens`; `vault_index_epochs` (new): `vault_id`, `epoch`, `created_at`, `retired_at`.
- **API and events:** audit `vault.index_epoch_rotated`.
- **UI:** Settings shows the current index epoch next to the key rotation state.
- **Repo placement:** `packages/core/src/vault/search-tokens.ts` (new), `packages/db/src/repos/vault-index.ts` (new).
- **Dependencies:** ENC-242, ENC-088.
- **Acceptance:**
  - [ ] Tokens carry an epoch.
  - [ ] Old-epoch records are found locally and rewritten on write.
  - [ ] No cross-epoch fallback.
  - [ ] Rotation shares the content key trigger.
  - [ ] The 90 day deletion is a proposal.
  - [ ] The epoch mismatch test exists.
- **Test plan:** unit test for lookup epoch filtering, manual script rotating keys and searching.
- **Sources:** our design.
- **Baseline:** `[ ]` no epoch or search-key version exists. The only versioned key field is the sealed item's (`private-vault/vault-key.ts:55`) and it is not an index epoch.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-244 What the token index leaks

- **Parent / sub-features:** parent ENC-242; children ENC-240 (scope)
- **What it does:** The spec states plainly what an observer of the token table can infer, because an index that is not understood cannot be defended.
- **Rules and edge cases:**
  - 1. Frequency is visible: a token that appears on many records shows that those records share a word, though not which word.
  - 2. Equality is testable: someone who guesses a word and holds the vault key can confirm the guess; without the key they cannot compute the token.
  - 3. Record count per token is visible, and so is the change in that count over time, which can date a write.
  - 4. Field tags are visible, so title words are distinguishable from body words.
  - 5. To limit frequency leakage, tokens for stop words are not stored, using a fixed list of 120 common words per language, stated as a proposal.
  - 6. A test asserts that a stop word produces no token row.
- **Data:** stop list as a versioned constant `SEARCH_STOPWORDS_V1`.
- **API and events:** none.
- **UI:** The vault security page states these four leaks in plain words.
- **Repo placement:** `packages/core/src/vault/search-tokens.ts` (new).
- **Dependencies:** ENC-242.
- **Acceptance:**
  - [ ] Four leaks are stated in the spec.
  - [ ] Four leaks are stated in the UI.
  - [ ] Equality testing is described honestly.
  - [ ] Stop words are not stored.
  - [ ] The list is 120 words per language by proposal.
  - [ ] The stop word test exists.
- **Test plan:** unit test for the stop list, manual read of the security page with a reviewer.
- **Sources:** our design; the general leakage of keyed equality indexes is documented in the research file (unverified).
- **Baseline:** `[ ]` nothing; there is no index for a leak analysis to describe.
- **Arabic and RTL:** The stop list exists for Arabic and English separately, and the Arabic list folds the same variants as ENC-241.

### ENC-245 The index on a shared or borrowed device

- **Parent / sub-features:** parent ENC-241; children ENC-130 (shared devices)
- **What it does:** On a shared device the index is per vault and per profile, and signing out removes it with the rest of the local data.
- **Rules and edge cases:**
  - 1. Each vault profile has its own index file and its own device key, so one profile cannot search another's records.
  - 2. Signing out deletes the index file and the key, and the deletion is reported in settings as done before the app closes.
  - 3. A kiosk or shared-device mode (ENC-130) disables the persistent index and searches only what is decrypted in the current session, so nothing remains on disk.
  - 4. Switching profiles is a full unload, not a cache swap, and the previous profile's index is closed first.
  - 5. A crash during a profile switch must not leave an index file whose key is gone; the file is deleted before the key, and an orphan file is deleted at next start.
  - 6. A test asserts that after sign-out no index file remains in the app data directory.
- **Data:** index files under the app data directory, one per profile id.
- **API and events:** audit `vault.index_cleared` with profile id only.
- **UI:** The sign-out confirmation lists the index among what is removed.
- **Repo placement:** `packages/core/src/vault/search-index.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-241, ENC-130, ENC-230.
- **Acceptance:**
  - [ ] Index is per profile.
  - [ ] Sign-out deletes file and key.
  - [ ] Shared mode keeps nothing on disk.
  - [ ] Profile switch unloads.
  - [ ] Deletion order is file then key.
  - [ ] The no-file-after-signout test exists.
- **Test plan:** unit test for deletion order, manual script on a shared machine.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; no shared-device input reaches any search path, and none exists.
- **Arabic and RTL:** The sign-out list is Arabic and right-aligned, and the index line names the profile.

### ENC-246 Searching an encrypted export

- **Parent / sub-features:** parent ENC-240; children ENC-180 (export to recipient)
- **What it does:** An encrypted export carries its own index, so the recipient can search it without the sender's device and without the service.
- **Rules and edge cases:**
  - 1. The export bundle contains the index file encrypted under the export key, so the recipient gets search without a rebuild.
  - 2. The index in the bundle has no tokens and no epoch, because there is no service to query; it is purely local.
  - 3. The recipient's viewer indexes any record the bundle's index does not cover on first open.
  - 4. If the bundle carries no index, the viewer builds one and states the time it takes for large vaults.
  - 5. The export never includes the search key, so a leaked bundle does not let anyone test guesses against the live vault's tokens.
  - 6. A test asserts that a bundle without an index is still searchable after the build step.
- **Data:** bundle layout gains `index.bin` and `index.meta.json` (counts only).
- **API and events:** none.
- **UI:** The export dialog states whether the index is included and its size.
- **Repo placement:** `packages/core/src/vault/export.ts` (new), `apps/web/src/app/(vault)/export/` (verified area).
- **Dependencies:** ENC-240, ENC-180, ENC-241.
- **Acceptance:**
  - [ ] The bundle carries an index.
  - [ ] No tokens and no epoch in the bundle.
  - [ ] Missing records are indexed on open.
  - [ ] A missing index triggers a build with a time estimate.
  - [ ] The search key is never exported.
  - [ ] The build test exists.
- **Test plan:** unit test for bundle layout, manual script opening a bundle on a second machine.
- **Sources:** our design.
- **Baseline:** `[ ]` an export archive exists (`vault/export.ts:130` `buildVaultArchive`) and it carries no index a search could read.
- **Arabic and RTL:** The export dialog text is Arabic; the file names stay Latin.

### ENC-247 Deleting a record and the index

- **Parent / sub-features:** parent ENC-241; children ENC-243 (epochs)
- **What it does:** Deleting a record removes its terms from the local index and its tokens from the service, and a tombstone keeps a late device from re-adding them.
- **Rules and edge cases:**
  - 1. Local deletion removes terms by record id in one pass, and the index file is compacted when the removed share passes 20 percent, stated as a proposal.
  - 2. Server deletion removes token rows for that record id and writes a tombstone with the deletion time.
  - 3. A device that later syncs a token write for a tombstoned record is refused, so a stale device cannot resurrect a deleted word list.
  - 4. Tombstones are kept for 90 days and then dropped with the rest of the sync history.
  - 5. Deletion of a whole vault drops every token row for that vault in one statement and the index files on each device on next open.
  - 6. A test asserts that a token write for a deleted record is rejected.
- **Data:** `vault_index_tombstones` (new): `vault_id`, `record_id`, `deleted_at`.
- **API and events:** audit `vault.index_record_removed` with record id.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/search-index.ts` (new), `packages/db/src/repos/vault-index.ts` (new).
- **Dependencies:** ENC-241, ENC-243, ENC-050.
- **Acceptance:**
  - [ ] Local deletion removes terms by id.
  - [ ] Compaction at 20 percent by proposal.
  - [ ] Tokens removed with a tombstone.
  - [ ] Late token writes are refused.
  - [ ] Tombstones last 90 days.
  - [ ] The resurrection test exists.
- **Test plan:** unit test for tombstone refusal, a sync test with an old device.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; there is no index record to delete, and item deletion does not exist either (`private-vault/shred.ts:13` is vault level).
- **Arabic and RTL:** no direction-specific behavior.

### ENC-248 When the index is missing or wrong

- **Parent / sub-features:** parent ENC-241; children ENC-240 (scope)
- **What it does:** Search fails in a way a person can act on when the index is absent, stale or unreadable, and it never silently returns partial results as if they were complete.
- **Rules and edge cases:**
  - 1. Missing index: search offers a rebuild with an estimated time based on the record count and states that results are incomplete until it finishes.
  - 2. Stale index: a record written by another device that the index does not cover is found by a token lookup when sync is on, and the result is marked as found remotely.
  - 3. Unreadable index: a failed integrity check discards the file and rebuilds, and the failure is reported once with the file size, never with content.
  - 4. A rebuild that fails twice stops and offers the raw list sorted by date, so the vault is still usable.
  - 5. The empty result state distinguishes "no match" from "index incomplete", because those are different answers to the person.
  - 6. A test asserts that a truncated index file leads to a rebuild and not to a crash.
- **Data:** `index.meta` with `record_count`, `built_at`, `checksum`.
- **API and events:** none.
- **UI:** Three states with distinct wording and the rebuild action.
- **Repo placement:** `packages/core/src/vault/search-index.ts` (new).
- **Dependencies:** ENC-241, ENC-247.
- **Acceptance:**
  - [ ] Missing index offers a rebuild with an estimate.
  - [ ] Remote-only results are marked.
  - [ ] A bad checksum rebuilds.
  - [ ] Two failures fall back to a date list.
  - [ ] Empty states are distinguished.
  - [ ] The truncated file test exists.
- **Test plan:** unit tests for each failure branch, UI test for the three empty states.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; with no index there is no missing or wrong index state.
- **Arabic and RTL:** The three empty states are separate Arabic sentences, not one sentence with a variable.

### ENC-249 What search will not do

- **Parent / sub-features:** parent ENC-240
- **What it does:** The spec lists the searches the product refuses, so nobody builds a feature that quietly breaks the vault's promise.
- **Rules and edge cases:**
  - 1. No fuzzy or approximate match that would require the service to hold plaintext terms; typo tolerance is limited to what the local index can compute.
  - 2. No cross-vault search, even for the same person, because a shared result list would be a join across vaults.
  - 3. No search over a vault the device has not unlocked, including a search initiated from a notification.
  - 4. No server-side ranking, since ranking needs the text.
  - 5. No saved search that the service stores; a saved search lives on the device and is encrypted like content.
  - 6. No search inside attachments whose text has not been extracted locally (ENC-190), and the result list says so when a match might be inside one.
- **Data:** saved searches are device-local records with the same encryption as content.
- **API and events:** none.
- **UI:** The search panel states the limits in a short help section.
- **Repo placement:** `packages/core/src/vault/search.ts` (new).
- **Dependencies:** ENC-240, ENC-190.
- **Acceptance:**
  - [ ] No service-side fuzzy match.
  - [ ] No cross-vault search.
  - [ ] No search on a locked vault.
  - [ ] No server ranking.
  - [ ] Saved searches stay on the device.
  - [ ] Attachment limits are stated in results.
- **Test plan:** unit tests asserting each refusal returns a typed error, manual read of the help text.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for search.
- **Arabic and RTL:** The help section is Arabic and right-aligned; the attachment notice names the file.
