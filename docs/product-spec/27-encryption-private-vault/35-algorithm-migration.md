# 27.35 Changing the algorithms

**Status:** reachable - `packages/core/src/sync-crypto.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

An algorithm that is safe today is not safe forever. These entries set how the envelope names its algorithm, how a migration runs, and what a migration cannot fix.

### ENC-340 The envelope names its algorithm

- **Parent / sub-features:** children ENC-341 (plan), ENC-343 (version fields), ENC-349 (limits)
- **What it does:** Every envelope states its key derivation, cipher and version, and a reader refuses anything it does not implement by name.
- **Rules and edge cases:**
  - 1. The envelope carries `kdf`, `cipher` and `version`, and a reader dispatches on all three.
  - 2. An unknown value in any field is refused with a code that names the field and the value.
  - 3. The current values are recorded in one constant, and no module hardcodes an algorithm name.
  - 4. A reader never falls back to a default algorithm when a field is missing, because a missing field is a malformed envelope.
  - 5. The refusal is the same for a tampered field and an unknown one, so a reader does not become an oracle for which algorithms exist.
  - 6. A test asserts refusal for each of the three fields and the same response shape for both causes.
- **Data:** `ENVELOPE_ALGORITHMS` constant with current and supported values.
- **API and events:** refusal code `envelope_algorithm_unsupported`.
- **UI:** The security page states the current algorithms in plain words.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (verified), `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-001, ENC-006, ENC-341.
- **Acceptance:**
  - [ ] Three fields are dispatched.
  - [ ] Unknown values name the field.
  - [ ] Values live in one constant.
  - [ ] No default fallback exists.
  - [ ] Refusals do not differ by cause.
  - [ ] The field tests exist.
- **Test plan:** unit tests per field, a check that no module hardcodes a name.
- **Sources:** our design; `packages/core/src/sync-crypto.ts` implements one KDF and one cipher today (verified).
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` pins one version and one algorithm pair (`v: z.literal(1)` at `:37`, `kdf` at `:38`, `iterations` bounded 10,000 to 2,000,000 at `:39`, `cipher` at `:40`), so an envelope names its algorithm and there is no second one to migrate to. `packages/core/src/vault/algorithm.ts` is absent.
- **Arabic and RTL:** Algorithm names stay Latin inside the Arabic sentence.

### ENC-341 The migration plan and its phases

- **Parent / sub-features:** parent ENC-340; children ENC-342 (hybrid), ENC-344 (re-encryption)
- **What it does:** A migration runs in four phases: write new, read both, re-encrypt, retire old, and each phase has an exit condition.
- **Rules and edge cases:**
  - 1. Phase 1 writes the new algorithm for new content while old content stays readable.
  - 2. Phase 2 accepts both on read and is the longest phase, because it waits for clients to update (ENC-334).
  - 3. Phase 3 re-encrypts existing content in batches with progress, as ENC-322 does for a compromised key.
  - 4. Phase 4 removes the old reader, and it happens only when the re-encryption report shows zero remaining old envelopes.
  - 5. A phase that cannot meet its exit condition stops the plan rather than proceeding, and the stop is announced to owners.
  - 6. A test asserts the phase transitions and that phase 4 is blocked by one remaining old envelope.
- **Data:** `algorithm_migrations` (new): `id`, `from_alg`, `to_alg`, `phase`, `started_at`, `completed_at`, `remaining_old`.
- **API and events:** audit `vault.algorithm_phase_changed`.
- **UI:** The security page shows the current phase and the remaining count.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-340, ENC-322, ENC-334.
- **Acceptance:**
  - [ ] Four phases are defined.
  - [ ] Phase 2 waits for clients.
  - [ ] Phase 3 runs in batches with progress.
  - [ ] Phase 4 needs zero remaining.
  - [ ] A failed exit condition stops the plan.
  - [ ] The phase-4 block test exists.
- **Test plan:** unit tests over the phase machine, a manual run on a staging vault.
- **Sources:** our design.
- **Baseline:** `[ ]` no migration plan exists: `packages/core/src/vault/algorithm.ts` is absent and nothing in the tree describes phases.
- **Arabic and RTL:** The phase names are Arabic and the remaining count is a digit.

### ENC-342 Hybrid mode

- **Parent / sub-features:** parent ENC-341; children ENC-343 (fields)
- **What it does:** During a migration to a stronger algorithm the envelope can carry two key agreements, and the content is readable only if both succeed.
- **Rules and edge cases:**
  - 1. Hybrid mode combines a classical key agreement with a post-quantum one, and the content key is derived from both.
  - 2. Both must succeed; a failure in either refuses the envelope, so the weaker half cannot be attacked alone.
  - 3. The hybrid envelope is larger and the size is stated in the record cap accounting (ENC-270).
  - 4. A client that does not implement the post-quantum half refuses a hybrid envelope by name rather than reading only the classical half.
  - 5. Hybrid mode is a phase, not a permanent state, and the plan says which algorithm it migrates to.
  - 6. A test asserts the both-must-succeed rule and the refusal from a classical-only client.
- **Data:** envelope fields `kex_classical`, `kex_pq`, `hybrid` flag.
- **API and events:** refusal code `envelope_hybrid_unsupported`.
- **UI:** The security page states when hybrid mode is active.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-341, ENC-340.
- **Acceptance:**
  - [ ] Both halves are required.
  - [ ] Either failure refuses.
  - [ ] The size is accounted for.
  - [ ] Old clients refuse by name.
  - [ ] Hybrid is a phase.
  - [ ] The both-must-succeed test exists.
- **Test plan:** unit tests with fixtures per half failing, a size measurement.
- **Sources:** our design; the algorithm choice is a design decision, and no vendor parameter is adopted here.
- **Baseline:** `[ ]` no hybrid mode exists: `packages/core/src/sync-crypto.ts` carries one cipher and one KDF per envelope (`:38`, `:40`), with no field for a second.
- **Arabic and RTL:** The statement is Arabic and keeps the algorithm names in Latin.

### ENC-343 What the envelope version records

- **Parent / sub-features:** parent ENC-340; children ENC-344 (re-encryption)
- **What it does:** The version field identifies the full parameter set, including iteration counts and nonce sizes, so a change in any parameter is a new version.
- **Rules and edge cases:**
  - 1. A version maps to one tuple of kdf, iteration count, cipher, nonce size and tag size.
  - 2. Raising an iteration count is a new version, not a silent change under the old one.
  - 3. The mapping table is kept for every supported version and is part of the algorithm constant.
  - 4. A reader uses the version's tuple and never the current default, so an old envelope is read with its own parameters.
  - 5. A version number is never reused, and the constant records retired versions with their tuples for the audit trail.
  - 6. A test asserts that an envelope with a version and a mismatched iteration count is refused.
- **Data:** `ENVELOPE_VERSIONS` table with tuples.
- **API and events:** refusal code `envelope_version_mismatch`.
- **UI:** The security page lists the current version and its parameters.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new), `packages/core/src/sync-crypto.ts` (verified).
- **Dependencies:** ENC-340, ENC-003.
- **Acceptance:**
  - [ ] A version maps to one tuple.
  - [ ] Iteration changes are new versions.
  - [ ] Old tuples stay in the table.
  - [ ] Readers use the envelope's own tuple.
  - [ ] Versions are never reused.
  - [ ] The mismatch test exists.
- **Test plan:** unit tests per version, a table consistency test.
- **Sources:** our design; `packages/core/src/sync-crypto.ts` uses 210,000 iterations and AES-256-GCM today (verified).
- **Baseline:** `[~]` the current parameters exist and there is no version table: the envelope records `v`, `kdf`, `iterations` and `cipher` (`packages/core/src/sync-crypto.ts:37` to `:40`), and no table or module maps a version to the parameters it means.
- **Arabic and RTL:** Parameters are shown as Latin names with numeric values.

### ENC-344 Re-encrypting under the new algorithm

- **Parent / sub-features:** parent ENC-341; children ENC-345 (verification)
- **What it does:** Re-encryption reads each old envelope, decrypts with its own version's parameters, and writes a new envelope with the new version.
- **Rules and edge cases:**
  - 1. The batch size is 200 records, matching the other batch jobs, and each batch commits before the next.
  - 2. The old envelope is kept in version history (ENC-273) until the plan reaches phase 4, so a failure is recoverable.
  - 3. A record that fails to decrypt under its own version is listed as residual and does not stop the batch after it.
  - 4. Re-encryption never changes the content key, only the wrapping and the envelope parameters, so record ids stay stable.
  - 5. Progress is reported as done, remaining and the count of residual failures.
  - 6. A test asserts the batch size, the residual listing and that a record id survives re-encryption.
- **Data:** `rekey_jobs` reused with `kind = algorithm`.
- **API and events:** audit `vault.algorithm_reencrypted`.
- **UI:** The progress panel with the three numbers.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-322, ENC-273.
- **Acceptance:**
  - [ ] Batches are 200.
  - [ ] Old envelopes stay until phase 4.
  - [ ] Residual failures are listed.
  - [ ] Record ids stay stable.
  - [ ] Progress has three numbers.
  - [ ] The id-stability test exists.
- **Test plan:** unit tests with a fixture vault, manual run on staging.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: nothing re-encrypts an existing envelope, and `packages/core/src/vault/algorithm.ts` is absent.
- **Arabic and RTL:** The three numbers appear in one Arabic sentence.

### ENC-345 Verifying a migration

- **Parent / sub-features:** parent ENC-344; children ENC-346 (interoperability)
- **What it does:** A migration is verified by opening a sample of records under the new version and by checking that no old envelope remains in the current set.
- **Rules and edge cases:**
  - 1. The sample is 1 percent of records or 200 records, whichever is larger, stated as a proposal.
  - 2. Verification opens each sampled record and checks its version field against the current one.
  - 3. A count query asserts zero current envelopes with an old version before phase 4 is offered.
  - 4. The verification report is kept with the migration row and is readable by owners.
  - 5. A failed sample opens the record's history and reports which version failed, without exposing content.
  - 6. A test asserts the sample size rule and the zero-old-count gate.
- **Data:** `algorithm_migrations.verified_at`, `sample_failures`.
- **API and events:** `POST /api/vault/algorithm/verify`; audit `vault.algorithm_verified`.
- **UI:** The verification panel with the sample result.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-344, ENC-341.
- **Acceptance:**
  - [ ] The sample is 1 percent or 200.
  - [ ] Version fields are checked.
  - [ ] Zero old envelopes gates phase 4.
  - [ ] The report is kept and readable.
  - [ ] Failures name the version.
  - [ ] The gate test exists.
- **Test plan:** unit tests on a fixture, a manual verification on staging.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: there is no migration to verify and no verification routine.
- **Arabic and RTL:** The report rows are Arabic with counts as digits.

### ENC-346 Old clients during a migration

- **Parent / sub-features:** parent ENC-341; children ENC-334 (skew)
- **What it does:** Phase 2 lasts until the minimum client version supports the new algorithm, and a client below it is refused rather than served old envelopes.
- **Rules and edge cases:**
  - 1. The minimum version is raised to the first client release that reads the new algorithm (ENC-337).
  - 2. A client below the minimum is refused at sign-in with the update message, and its unsynced local changes stay on the device until it updates.
  - 3. The migration does not wait indefinitely: phase 2 has a stated maximum of 180 days, after which phase 3 begins and lagging clients are refused, stated as a proposal.
  - 4. The refusal is announced to owners 14 days before it takes effect (PRM-406).
  - 5. A client that updates mid migration resumes its unsynced changes and writes them under the new version.
  - 6. A test asserts the minimum version gate and that unsynced changes survive an update.
- **Data:** `MIN_CLIENT_VERSIONS` per ENC-337.
- **API and events:** status 426 per ENC-337.
- **UI:** The update screen and the unsynced-changes notice.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new), `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-337, PRM-406.
- **Acceptance:**
  - [ ] The minimum follows the new reader.
  - [ ] Old clients are refused at sign-in.
  - [ ] Unsynced changes stay local.
  - [ ] Phase 2 has a 180 day maximum by proposal.
  - [ ] The refusal is announced.
  - [ ] The update-resume test exists.
- **Test plan:** unit tests with simulated client versions, a manual update run.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no old-client handling, and `packages/core/src/vault/clients.ts` is absent.
- **Arabic and RTL:** The unsynced notice is Arabic and names the count of pending changes.

### ENC-347 Size and cost of a migration

- **Parent / sub-features:** parent ENC-341; children ENC-349 (limits)
- **What it does:** The plan states the size and time cost of each phase before it starts, so a person knows what a migration asks of their device and storage.
- **Rules and edge cases:**
  - 1. The estimate uses the current record count and the size difference between the versions.
  - 2. A hybrid envelope's overhead is stated per record, and a vault over a threshold is warned before phase 3.
  - 3. The time estimate is stated in device-minutes, not wall-clock days, because devices run at different speeds.
  - 4. A device with less than the needed free space refuses phase 3 on that device and says how much is needed (ENC-275).
  - 5. The estimate is recomputed when phase 3 starts, because the vault changed since the plan was written.
  - 6. A test asserts the estimate fields and the free-space refusal.
- **Data:** `algorithm_migrations.estimated_bytes`, `estimated_device_minutes`.
- **API and events:** none.
- **UI:** The plan summary before phase 3.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-342, ENC-275.
- **Acceptance:**
  - [ ] The estimate uses record count and size difference.
  - [ ] Hybrid overhead is stated per record.
  - [ ] Time is in device-minutes.
  - [ ] Low space refuses on that device.
  - [ ] The estimate is recomputed at phase 3.
  - [ ] The free-space test exists.
- **Test plan:** unit tests on a fixture vault, a manual run with limited disk.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no size or cost measurement for a migration.
- **Arabic and RTL:** The estimate line is Arabic with bytes and minutes as digits.

### ENC-348 The record a migration leaves

- **Parent / sub-features:** parent ENC-341; children ENC-349 (limits)
- **What it does:** A migration leaves a record of its phases, counts and verification, and it contains no key material or content.
- **Rules and edge cases:**
  - 1. Recorded: from and to algorithm, phase changes with times, re-encrypted counts, residual count, sample result.
  - 2. Never recorded: keys, ciphertext, record titles or envelope bytes.
  - 3. The record is readable by owners and, for a workspace, by custodians.
  - 4. The record is kept after completion for the audit retention window.
  - 5. A person can export their own migration record with the same fields.
  - 6. A test asserts the field set and that no envelope bytes appear.
- **Data:** `algorithm_migrations` rows kept after completion.
- **API and events:** `GET /api/vault/algorithm/migrations`.
- **UI:** The migration history list.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new), `packages/db/src/repos/workspace-audit-read.ts` (verified area).
- **Dependencies:** ENC-341, PRM-150.
- **Acceptance:**
  - [ ] Five field groups are recorded.
  - [ ] No key or content data.
  - [ ] Readable by the right roles.
  - [ ] Kept after completion.
  - [ ] Export carries the same fields.
  - [ ] The field-set test exists.
- **Test plan:** unit test over a fixture migration, handler test for read permissions.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no migration record is written, and `packages/db/src/repos/audit.ts` does not exist either; the audit area is `packages/db/src/repos/workspace-audit-read.ts` over `workspace_audit_log`.
- **Arabic and RTL:** The history rows are Arabic and the algorithm names stay Latin.

### ENC-349 What a migration cannot promise

- **Parent / sub-features:** parent ENC-340
- **What it does:** The spec states what changing an algorithm does not achieve, so a completed migration is not read as a reset.
- **Rules and edge cases:**
  - 1. It does not undo a past compromise; a key that leaked stays leaked (ENC-323).
  - 2. It does not make an old copy of the ciphertext unreadable, and an attacker who kept it can still attack the old algorithm.
  - 3. It does not prove the new algorithm is unbroken, only that it is the current best choice.
  - 4. It does not protect a device that has not updated, which is why phase 2 has a deadline.
  - 5. It does not change the threat of a compromised endpoint; an unlocked device leaks plaintext whatever the algorithm.
  - 6. A test asserts the limits text lists these five points and that the migration panel links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text on the migration panel.
- **Repo placement:** `packages/core/src/vault/algorithm.ts` (new).
- **Dependencies:** ENC-340, ENC-323, ENC-309.
- **Acceptance:**
  - [ ] Past compromise is stated.
  - [ ] Old copies are stated.
  - [ ] The new algorithm is not proven.
  - [ ] Unupdated devices are stated.
  - [ ] Endpoint compromise is stated.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: with no migration there is no statement of what one cannot promise.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
