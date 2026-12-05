# 27.27 A vault that can show it was not edited behind your back

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

The service cannot read the vault, so it cannot prove the vault is unchanged. The device can prove that much to itself. These entries cover the local history chain, what it proves, and what it cannot.

### ENC-260 Why the vault keeps its own history

- **Parent / sub-features:** children ENC-261 (chain), ENC-262 (proof), ENC-269 (limits)
- **What it does:** Each device keeps a chained record of its own changes, so a later reader can tell whether a record was altered without a corresponding change entry.
- **Rules and edge cases:**
  - 1. The chain is local first and exists even with sync off, because the risk it addresses is a modified local file, not only a modified server.
  - 2. It records changes to records the device wrote or received, not reads, so the chain is about content and not about behaviour.
  - 3. The purpose is detection, not prevention: an attacker with the device key can rewrite the chain too, and ENC-262 says so.
  - 4. The chain is not a backup and cannot restore a record; it can only say whether a record matches its last entry.
  - 5. A person can turn the chain off, and the vault then states that tamper detection is off wherever it reports its protections.
  - 6. A test asserts that a record edited directly in the database file is reported as a mismatch on next open.
- **Data:** `vault_chain` (new, device local): `seq`, `record_id`, `entry_hash`, `prev_hash`, `created_at`.
- **API and events:** none.
- **UI:** The vault security page with the chain state.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-030, ENC-210, ENC-050.
- **Acceptance:**
  - [ ] The chain works with sync off.
  - [ ] It records content changes, not reads.
  - [ ] It is detection only.
  - [ ] It is not a backup.
  - [ ] Turning it off is stated as a loss.
  - [ ] The direct-edit test exists.
- **Test plan:** unit test that mutates a stored record and expects a mismatch, manual read of the security page.
- **Sources:** our design.
- **Baseline:** `[ ]` no vault chain exists. The primitives are there (`crypto-sync.ts:137` `canonicalJson`, `:167` `sha256Hex`), and hash chaining already exists at the database layer for page history (`packages/db/src/repos/page-history.ts:177`) and is named as a design in `access/audit-view.ts:7`.
- **Arabic and RTL:** The security page statement is Arabic and says plainly that detection is not prevention.

### ENC-261 The shape of one chain entry

- **Parent / sub-features:** parent ENC-260; children ENC-263 (checkpoints), ENC-267 (pruning)
- **What it does:** Each entry hashes the previous entry and the change it describes, using canonical JSON so two devices hash the same content identically.
- **Rules and edge cases:**
  - 1. The hashed payload is canonical JSON of the record id, the operation, the ciphertext hash and the previous hash, so no plaintext enters the hash input.
  - 2. The hash is SHA-256 over that payload, hex encoded, and stored with the sequence number.
  - 3. `prev_hash` of the first entry is 64 zero characters, which makes a truncated chain detectable.
  - 4. The ciphertext hash is taken over the stored ciphertext bytes, so re-encrypting the same content with a new iv produces a new entry, which is correct because the stored bytes changed.
  - 5. Sequence numbers are per device and never reused, even after a prune (ENC-267).
  - 6. A test asserts that two devices hashing the same logical change with the same previous hash produce the same entry hash.
- **Data:** as ENC-260, plus `ciphertext_hash`, `operation`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-260.
- **Acceptance:**
  - [ ] The payload is canonical JSON of four fields.
  - [ ] SHA-256 hex is the hash.
  - [ ] The first entry uses 64 zeros.
  - [ ] The hash covers ciphertext, not plaintext.
  - [ ] Sequence numbers are never reused.
  - [ ] The determinism test exists.
- **Test plan:** unit test with a fixed payload comparing hashes, unit test for the zero prefix.
- **Sources:** our design; `packages/core/src/crypto-sync.ts` (verified, canonicalJson and sha256).
- **Baseline:** `[~]` canonical JSON and a hex digest exist (`crypto-sync.ts:137,167`) and no chain entry type does.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-262 What a matching chain proves

- **Parent / sub-features:** parent ENC-261; children ENC-269 (limits)
- **What it does:** The spec states exactly what a verified chain shows and what it does not, in the same words the interface uses.
- **Rules and edge cases:**
  - 1. It shows that the stored ciphertext matches the last entry the device wrote for that record, and that the entries link back to the first.
  - 2. It does not show that the content was ever true, only that it has not changed since the entry.
  - 3. It does not show who changed it; the chain has no author field, because a local chain cannot attest to a person.
  - 4. It does not protect against an attacker who holds the device key and rewrites the chain consistently, and the statement says this in one sentence.
  - 5. It does not prove anything to another person or to the service, because verification happens on the device that holds the chain.
  - 6. A test asserts that the interface text for these five statements matches the constant the code exposes.
- **Data:** the statement text as a versioned constant `CHAIN_PROOF_TEXT`.
- **API and events:** none.
- **UI:** The security page and the mismatch dialog use the same text.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-261, ENC-269.
- **Acceptance:**
  - [ ] What it shows is stated.
  - [ ] Truth is not claimed.
  - [ ] No author is claimed.
  - [ ] Key-holding attackers are named.
  - [ ] No third-party proof is claimed.
  - [ ] The text-match test exists.
- **Test plan:** unit test comparing UI strings to the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; with no chain entry there is nothing to verify.
- **Arabic and RTL:** The Arabic statement is reviewed for the same five points, not translated word for word from English.

### ENC-263 A checkpoint the device cannot rewrite

- **Parent / sub-features:** parent ENC-261; children ENC-264 (verify)
- **What it does:** The device writes a signed checkpoint of the chain head to the service, so a fully rewritten local chain is still detectable when the checkpoint is older than the rewrite.
- **Rules and edge cases:**
  - 1. The checkpoint is a signature over the device id, the sequence number and the head hash, using the device signing key (ENC-026).
  - 2. It is written at most once per day and on every 500th entry, stated as a proposal, so the service sees a bounded rate.
  - 3. The checkpoint contains no record ids and no hashes of individual records, only the head, so the service learns a counter and nothing about content.
  - 4. The service stores checkpoints append only and returns the latest one on request; it cannot forge one without the device key.
  - 5. On open, the device compares its head against the stored checkpoint for its device id, and a mismatch where the stored sequence is higher than the local one is reported as `chain_rollback`.
  - 6. A test asserts that deleting the last 10 entries is detected through the checkpoint.
- **Data:** `chain_checkpoints` (server): `device_id`, `seq`, `head_hash`, `signature`, `created_at`.
- **API and events:** `POST /api/vault/chain/checkpoint`, `GET /api/vault/chain/checkpoint?device=:id`.
- **UI:** The mismatch dialog names the rollback case.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new), `apps/web/src/server/handlers/vault/chain/route.ts` (new).
- **Dependencies:** ENC-261, ENC-026, ENC-210.
- **Acceptance:**
  - [ ] The checkpoint is signed with the device key.
  - [ ] The rate is one per day and every 500 entries by proposal.
  - [ ] Only the head goes out.
  - [ ] The service cannot forge one.
  - [ ] Rollback is detected by sequence.
  - [ ] The truncation test exists.
- **Test plan:** unit test with a forged checkpoint, handler test for append-only storage.
- **Sources:** our design; `packages/core/src/identity-crypto.ts` provides ECDSA P-256 signing (verified).
- **Baseline:** `[~]` signing exists for identity requests (`packages/core/src/identity-crypto.ts:130` `requestSigningPayload`) and no checkpoint is signed.
- **Arabic and RTL:** The rollback message is Arabic and names the two sequence numbers.

### ENC-264 Verifying the chain on open

- **Parent / sub-features:** parent ENC-263; children ENC-268 (support proof)
- **What it does:** The app verifies the chain when it unlocks, reports a mismatch once, and never blocks the vault on a mismatch the person cannot resolve.
- **Rules and edge cases:**
  - 1. Verification walks from the last checkpointed entry forward, so the common case is fast and the cost is bounded by entries since the last checkpoint.
  - 2. A full verification is available in settings and reports progress, and it is the only mode that checks the whole history.
  - 3. A mismatch is reported once per open, with the record id and the two hashes, and the person can continue reading.
  - 4. A mismatch never deletes or rewrites anything automatically, because a mismatch can come from a bug and destroying content on a bug is worse.
  - 5. If more than 1 percent of entries mismatch, the vault opens read-only and offers the export path, stated as a proposal.
  - 6. A test asserts that a mismatch leaves the record readable and writes no new chain entry.
- **Data:** none new; verification result cached for the session.
- **API and events:** audit `vault.chain_mismatch` with record id and hashes.
- **UI:** The mismatch dialog with three actions: details, verify all, export.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-263, ENC-262.
- **Acceptance:**
  - [ ] Verification starts at the last checkpoint.
  - [ ] Full verification is manual.
  - [ ] A mismatch is reported once per open.
  - [ ] Nothing is deleted or rewritten.
  - [ ] The 1 percent rule is a proposal.
  - [ ] The readable-after-mismatch test exists.
- **Test plan:** unit tests for each branch, manual script editing one record.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing verifies anything on open: the controller's `read()` (`apps/web/src/lib/private-vault-controller.ts:132`) validates the row version and nothing else.
- **Arabic and RTL:** The dialog is Arabic with the hashes shown left to right in a monospace block.

### ENC-265 Two devices, one record

- **Parent / sub-features:** parent ENC-261; children ENC-264 (verify)
- **What it does:** Each device keeps its own chain, and a record's history across devices is a set of chains joined by the record id, never one merged chain.
- **Rules and edge cases:**
  - 1. Chains are per device and are never merged, because merging would require one device to trust another's ordering.
  - 2. A record that exists on two devices has two entries for the same content, which is expected and not a mismatch.
  - 3. Verification checks each device's chain for the records that device wrote, and a record with no local entry is reported as `not_local` rather than as a mismatch.
  - 4. A conflict resolution (ENC-220) writes an entry on the device that resolved it, naming both parents' hashes.
  - 5. Deleting a record on one device writes a deletion entry, and the other device's entry remains, which the mismatch report accounts for.
  - 6. A test asserts that a two-device record with identical content produces no mismatch on either device.
- **Data:** `chain_entries.parent_hashes` for a merge entry.
- **API and events:** none.
- **UI:** The record details show which device wrote the last entry.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-261, ENC-220, ENC-026.
- **Acceptance:**
  - [ ] Chains are never merged.
  - [ ] Duplicate content across devices is not a mismatch.
  - [ ] Missing local entries report `not_local`.
  - [ ] A resolution names both parents.
  - [ ] Deletions are accounted for.
  - [ ] The two-device test exists.
- **Test plan:** unit test with two simulated device chains, manual script editing on both.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; `vault/sync.ts:34` batches writes and carries no chain across devices.
- **Arabic and RTL:** Device names are whatever the person typed and follow the interface direction.

### ENC-266 What never enters the chain

- **Parent / sub-features:** parent ENC-261; children ENC-262 (proof)
- **What it does:** The chain hashes ciphertext and identifiers, and it never contains plaintext, key material or a content preview.
- **Rules and edge cases:**
  - 1. No plaintext field, no title, no tag and no excerpt appears in any entry or in the checkpoint.
  - 2. No key, wrapped key or key derivation parameter appears, because the chain is stored beside the ciphertext and must not add a second way to attack it.
  - 3. The record id is an opaque identifier and is the only content-adjacent value present.
  - 4. The chain file is itself encrypted with the device key, so a copy of the file without the key yields nothing.
  - 5. Logs and crash reports never include an entry payload, only the sequence number and a mismatch count.
  - 6. A test asserts that a fixture record's distinctive words appear nowhere in the chain file bytes.
- **Data:** as ENC-261; no additional fields.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-261, ENC-210.
- **Acceptance:**
  - [ ] No plaintext or title or tag or excerpt.
  - [ ] No key material.
  - [ ] Only the record id is content-adjacent.
  - [ ] The chain file is encrypted.
  - [ ] Logs carry counts only.
  - [ ] The bytes test exists.
- **Test plan:** unit test scanning the chain file for marker words, a log review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; there is no chain to keep a field out of.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-267 Pruning the chain without breaking it

- **Parent / sub-features:** parent ENC-261; children ENC-263 (checkpoints)
- **What it does:** Old entries are pruned to keep the file bounded, and pruning is done so that the remaining chain still verifies against its checkpoint.
- **Rules and edge cases:**
  - 1. Entries older than 180 days are pruned, stated as a proposal, and only entries below the newest checkpoint are eligible.
  - 2. Pruning writes a new first entry that records the checkpoint it starts from, so `prev_hash` of the new first entry is the checkpointed head, not zeros.
  - 3. The pruned file keeps a count of dropped entries, so the report can say how far back verification reaches.
  - 4. A prune never runs during a mismatch investigation, because removing the evidence first is the wrong order.
  - 5. Pruning is refused when the chain is over 1 percent mismatched, for the same reason.
  - 6. A test asserts that a pruned chain still verifies and that verification now starts at the checkpoint.
- **Data:** `chain_meta` with `dropped_entries`, `starts_at_seq`, `starts_at_hash`.
- **API and events:** audit `vault.chain_pruned` with the count.
- **UI:** The security page states how far back verification reaches.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new), `apps/worker/src/` (verified area).
- **Dependencies:** ENC-261, ENC-263, ENC-264.
- **Acceptance:**
  - [ ] The window is 180 days by proposal.
  - [ ] Only pre-checkpoint entries are eligible.
  - [ ] The new first entry starts at the checkpoint.
  - [ ] A dropped count is kept.
  - [ ] No prune during an investigation.
  - [ ] The pruned verify test exists.
- **Test plan:** unit test pruning then verifying, worker test for the job.
- **Sources:** our design.
- **Baseline:** `[~]` retention rules exist for page history (`packages/core/src/history/retention.ts:4,5` version and age caps) and nothing prunes a vault chain.
- **Arabic and RTL:** The reach statement is an Arabic sentence naming a number of days.

### ENC-268 Showing a mismatch to support

- **Parent / sub-features:** parent ENC-264; children ENC-262 (proof)
- **What it does:** A person can send support the mismatch facts without sending content, and support can say what the facts mean and cannot fix the record.
- **Rules and edge cases:**
  - 1. The support bundle carries sequence numbers, hashes, the entry count and the checkpoint comparison, and no record text.
  - 2. The record id is included because support needs to correlate, and the screen states that the id is included.
  - 3. Support cannot read the record and cannot re-sign a chain entry; the only actions are explaining and helping the person export.
  - 4. Support can confirm whether the device's checkpoint matches what the service holds, which is the one fact the person cannot check alone.
  - 5. The bundle is generated on the device and sent by the person, never uploaded automatically.
  - 6. A test asserts that the bundle contains no plaintext marker from a fixture record.
- **Data:** bundle file on the device.
- **API and events:** none automatic.
- **UI:** The bundle action inside the mismatch dialog with its statement.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-264, ENC-262, ENC-140.
- **Acceptance:**
  - [ ] Hashes and counts only.
  - [ ] The record id is included and disclosed.
  - [ ] Support cannot re-sign.
  - [ ] Checkpoint comparison is the support check.
  - [ ] Nothing uploads automatically.
  - [ ] The marker test exists.
- **Test plan:** unit test over a fixture, manual read of a generated bundle.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; `access/audit-view.ts:7` names hash chaining as a design and no support view exists for a mismatch.
- **Arabic and RTL:** The statement is Arabic and names the record id explicitly.

### ENC-269 What tamper evidence cannot do

- **Parent / sub-features:** parent ENC-260
- **What it does:** The spec lists the attacks this design does not stop, so the protection is not oversold.
- **Rules and edge cases:**
  - 1. It does not stop an attacker who holds the device key and rewrites both content and chain, except where a newer checkpoint exists.
  - 2. It does not stop an attacker who controls the service and withholds checkpoints, though the local chain still verifies on its own.
  - 3. It does not detect a change made before the first entry existed.
  - 4. It does not attribute a change to a person.
  - 5. It does not protect a record the device never wrote and never received, since nothing was chained.
  - 6. A test asserts that these five statements are present in the constant the interface renders.
- **Data:** the statement constant per ENC-262.
- **API and events:** none.
- **UI:** The limits section of the security page.
- **Repo placement:** `packages/core/src/vault/chain.ts` (new).
- **Dependencies:** ENC-260, ENC-262.
- **Acceptance:**
  - [ ] Key-holding attacker limit is stated.
  - [ ] Service withholding is stated.
  - [ ] Pre-history changes are stated.
  - [ ] No attribution is claimed.
  - [ ] Unchained records are stated.
  - [ ] The statement test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for tamper evidence.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming the attacker or the gap.
