# 27.9 Threat model, tests and review

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

A threat model that lives only in a document rots. These entries turn it into an inventory, a table and a set of tests that run.

### ENC-080 Asset inventory

- **Parent / sub-features:** children ENC-081 (actors), ENC-082 (mitigations), ENC-088 (defaults)
- **What it does:** The folder names every asset it protects, where it lives, and what an attacker gains from it, so a review can check that each asset has a mitigation.
- **Rules and edge cases:**
  - 1. Assets: vault items, the vault data key, the unlock secret and its record, the recovery key, the device private key, synced page content, backups, AI provider keys, push endpoints, session tokens, and the audit log.
  - 2. Each asset row records: location (device database, provider, browser memory, file on disk), lifetime, who may read it, and the impact if it leaks.
  - 3. Impact is one of `low`, `moderate`, `high`, `critical`, with a one-sentence reason, and no row is left blank.
  - 4. A new asset must be added in the same pull request that introduces it, and a review checklist item asks for the row.
  - 5. The inventory lives in this folder as a table and is not duplicated in a wiki.
  - 6. An asset that is device local is marked so, with the table name that proves it.
- **Data:** the table in this entry; no database table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file; review checklist under `.github/` (`unknown` whether one exists at this commit).
- **Dependencies:** ENC-068, PRM-051, PRM-077.
- **Acceptance:**
  - [ ] Every asset has a location, lifetime, reader and impact.
  - [ ] Device-local assets name their table.
  - [ ] A new asset requires a row.
  - [ ] The inventory is not duplicated elsewhere.
- **Test plan:** review checklist run per release, manual script (add an asset without a row and confirm review catches it).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 6 records the key management vocabulary used for the lifetime column. The research file is provisional and no NIST number is asserted.
- **Baseline:** `[ ]` NOT BUILT: no asset inventory. `assetInventory|ASSET_INVENTORY` over `packages/core/src` and `apps/web/src`: 0. Control: `clearedReport` fires in `packages/core/src/vault/health.ts:229`, so the search reaches the tree.
- **Arabic and RTL:** No interface text; the table is English only like the rest of the spec.

### ENC-081 Actors and trust boundaries

- **Parent / sub-features:** children ENC-081.1 (actors), ENC-081.2 (boundaries), ENC-081.3 (assumptions)
- **What it does:** The model names who can attack, what they can reach, and which assumptions the design relies on, so a change that breaks an assumption is visible.
- **Rules and edge cases:**
  - 1. Actors: the device owner, a person with physical device access, a malicious app on the same device, a browser extension with page access, a network attacker, the sync provider, a workspace member with a low role, a revoked member, and a stolen backup file.
  - 2. Boundaries: browser memory to disk, device to provider, provider to a second device, workspace to workspace, vault to the rest of the app.
  - 3. Assumptions stated plainly: the platform CSPRNG works, WebCrypto is not backdoored by the platform, the device clock is roughly correct, and the person keeps the recovery key somewhere they can reach.
  - 4. Each assumption has a fallback behavior when it fails, and the fallback is named in the same row.
  - 5. An actor outside the model is listed as out of scope with a reason, such as a compromised operating system vendor.
  - 6. A change to a boundary requires updating this entry in the same pull request.
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-080, ENC-068.
- **Acceptance:**
  - [ ] Every actor has a reach and a boundary.
  - [ ] Every assumption has a fallback.
  - [ ] Out-of-scope actors are listed with a reason.
  - [ ] Boundary changes update the entry.
- **Test plan:** design review each release, manual script (walk a new feature through the boundaries).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no actor model. `trustBoundary|TRUST_BOUNDARY` over both trees: 0. Control: `decideAccess` fires in `packages/core/src/permissions/guard.ts:27`; the nearest pieces are that and `packages/core/src/publicapi/scopes.ts:27`.
- **Arabic and RTL:** No interface text.

### ENC-082 Mitigation table

- **Parent / sub-features:** children ENC-082.1 (one row per asset), ENC-082.2 (residual risk), ENC-082.3 (owner)
- **What it does:** Each asset row in ENC-080 is paired with the mitigations that protect it and the residual risk that remains, with an id pointing at the entry that implements each mitigation.
- **Rules and edge cases:**
  - 1. A mitigation row names the spec id that implements it, so an unbuilt entry is visible as a gap rather than a claim.
  - 2. A mitigation with no entry is marked `missing` and blocks a release checklist item only for `critical` assets.
  - 3. Residual risk is stated in one sentence, and `none` is not allowed for a `critical` asset.
  - 4. The table is reviewed when an entry in this folder changes its baseline from `[ ]` to `[x]`.
  - 5. A mitigation that depends on a user action names the action and where it is asked.
  - 6. The table has one owner per row, which is a role name, not a person, so it survives staffing changes.
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-080, ENC-068, PRM-078.
- **Acceptance:**
  - [ ] Every mitigation names an implementing id or `missing`.
  - [ ] Critical assets have residual risk.
  - [ ] User-action mitigations name where they are asked.
  - [ ] Each row has a role owner.
- **Test plan:** review checklist, manual script (mark an entry as built and confirm the table update).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no mitigation table. `mitigationTable|mitigation table` over both trees: 0; the word `mitigation` appears only inside unrelated engine prose. Control: `CRASH_REDACTION_RULES` fires in `packages/core/src/logging/scrub.ts:14`.
- **Arabic and RTL:** No interface text.

### ENC-083 Test vectors and property tests

- **Parent / sub-features:** children ENC-083.1 (vectors), ENC-083.2 (properties), ENC-083.3 (coverage)
- **What it does:** The crypto helpers have published test vectors where the standard provides them, and property tests for the round trips that the standard does not cover.
- **Rules and edge cases:**
  - 1. Known-answer tests: SHA-256 of the empty string and of `abc`, HMAC-SHA256 with a published key and message, PBKDF2-HMAC-SHA256 with a published vector.
  - 2. Property tests: decrypting what was encrypted returns the input for 1,000 random payloads; two encryptions of the same input differ; a flipped bit anywhere in the ciphertext fails decryption.
  - 3. A property test seeds its random generator with a fixed seed in CI so a failure is reproducible.
  - 4. A vector that fails is never "fixed" by changing the expected value; the implementation changes or the entry records why the vector does not apply.
  - 5. Coverage: every exported function in `packages/core/src/crypto-sync.ts`, `sync-crypto.ts` and `identity-crypto.ts` has at least one test that exercises its failure path.
  - 6. The test suite runs in the existing unit job, not a new job.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** tests `packages/core/tests/crypto-vectors.test.ts` (new), `packages/core/tests/crypto-properties.test.ts` (new), CI in `.github/workflows/` (existing unit job).
- **Dependencies:** ENC-010, ENC-011, ENC-012, ENC-013.
- **Acceptance:**
  - [ ] The three known-answer vectors exist.
  - [ ] The three properties are tested.
  - [ ] Seeds are fixed in CI.
  - [ ] Every exported helper has a failure-path test.
- **Test plan:** run the suite, manual script (flip a bit in a fixture and confirm a test fails).
- **Sources:** our design; the vectors come from the published standards named in research `../research/encryption-local-first-E1.md` section 2, which lists the free and open primitives used here.
- **Baseline:** `[~]` BUILT: crypto tests, eleven files under `packages/core/tests/` - `packages/core/tests/crypto-sync.test.ts`, `packages/core/tests/identity-crypto.test.ts`, `packages/core/tests/private-vault-key.test.ts`, `packages/core/tests/private-vault-attempts.test.ts`, `packages/core/tests/sync-crypto.test.ts`, `packages/core/tests/vault-at-rest.test.ts`, `packages/core/tests/vault-key-ring.test.ts`, `packages/core/tests/vault-recovery.test.ts`, `packages/core/tests/vault-roundtrip.test.ts`, `packages/core/tests/vault-shred.test.ts`, `packages/core/tests/vault-dedupe.test.ts`. NOT BUILT: published vectors or property tests.
- **Arabic and RTL:** No interface text; a UTF-8 property case includes Arabic input so encoding bugs surface.

### ENC-084 Fuzz targets for the parsers

- **Parent / sub-features:** children ENC-084.1 (targets), ENC-084.2 (budget), ENC-084.3 (triage)
- **What it does:** The four parsers that read untrusted bytes get fuzz targets: the sync envelope, the backup document, the vault CSV import and the base32 secret reader.
- **Rules and edge cases:**
  - 1. Each target runs for 60 seconds in the nightly job (`proposal`) with a fixed corpus seed, and a crash writes the input to a corpus folder.
  - 2. A target must fail closed: an input that throws a typed error is fine, a hang or a crash is a defect.
  - 3. The envelope target asserts that a parse never allocates more than 10 MiB from a 1 MiB input.
  - 4. The CSV target asserts that a row count above the cap is refused rather than truncated.
  - 5. A found crash becomes a regression test with the exact input, added in the same pull request that fixes it.
  - 6. The nightly job fails the build on a new crash and does not fail on a timeout alone.
- **Data:** corpus files under `packages/core/tests/fuzz-corpus/` (new).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** tests `packages/core/tests/fuzz/` (new), CI nightly job in `.github/workflows/` (existing nightly workflow).
- **Dependencies:** ENC-001, ENC-050, ENC-074, ENC-070.
- **Acceptance:**
  - [ ] Four targets exist.
  - [ ] The nightly budget is 60 seconds each.
  - [ ] Each target asserts fail-closed behavior.
  - [ ] A crash becomes a regression test.
- **Test plan:** run the targets locally with a seed, manual script (inject a hanging input and confirm the budget stops it).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: fuzz tests for other parsers - `packages/core/tests/league-flush-fuzz.test.ts`, `packages/core/tests/database-formula-fuzz.test.ts`, `packages/core/tests/league-authority-fuzz.test.ts`, `packages/core/tests/commands-fuzzy.test.ts`. NOT BUILT: a fuzz target for `decodeShareString`; the pattern fires in 8 test lines and in none of those four files.
- **Arabic and RTL:** No interface text; the CSV corpus includes Arabic titles so the reader is exercised on multi-byte input.

### ENC-085 Timing checks on secret comparisons

- **Parent / sub-features:** children ENC-085.1 (scope), ENC-085.2 (method), ENC-085.3 (threshold)
- **What it does:** A test measures that a wrong-secret comparison and a right-secret comparison take the same time within a tolerance, so a regression to an early-exit comparison is caught.
- **Rules and edge cases:**
  - 1. The measured paths are `verifyPin`, `verifySecurityAnswer`, token hash verification and webhook signature verification.
  - 2. The method is 10,000 iterations per case on the CI machine, comparing the mean and the 95th percentile.
  - 3. The threshold is a difference of 5 percent or less (`proposal`), which is loose enough for a shared CI runner and tight enough to catch an early exit.
  - 4. A failing run prints both distributions, not only the verdict, so a flake can be diagnosed.
  - 5. The test is skipped on a runner that reports high variance and the skip is logged, rather than passing silently.
  - 6. The test never uses a real secret; it uses a fixed fixture value.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** tests `packages/core/tests/crypto-timing.test.ts` (new), CI unit job.
- **Dependencies:** ENC-012, ENC-040, PRM-127.
- **Acceptance:**
  - [ ] Four paths are measured.
  - [ ] The threshold is stated and printed.
  - [ ] A failure prints both distributions.
  - [ ] High-variance skips are logged.
- **Test plan:** run the suite, manual script (replace the helper with `===` in a branch and confirm the test fails).
- **Sources:** our design; the constant-time helpers in `packages/core/src/crypto-sync.ts` and `packages/core/src/focus-lock/pin.ts` are the code under test.
- **Baseline:** `[~]` BUILT: constant-time compare - `verifyPairingCode` (`packages/core/src/device-discovery/pairing-code.ts:82`) over `constantTimeEqual` (`packages/core/src/crypto-sync.ts`), used at `packages/core/src/share-channels/invites.ts:11`. NOT BUILT: a timing test.
- **Arabic and RTL:** No interface text.

### ENC-086 Cryptographic agility review

- **Parent / sub-features:** children ENC-086.1 (inventory), ENC-086.2 (replacement), ENC-086.3 (no silent change)
- **What it does:** Every algorithm in use is listed with its parameters, its record version and the plan if it must be replaced, so a future weakness has an answer that is not a rewrite.
- **Rules and edge cases:**
  - 1. The list covers PBKDF2-HMAC-SHA256, AES-256-GCM, SHA-256, HMAC-SHA256, ECDSA P-256, and the HMAC-SHA1 used only for one-time codes.
  - 2. Each row records where the algorithm appears, which version field identifies it in stored data, and what an upgrade would touch.
  - 3. A replacement requires a new envelope version (ENC-006), a migration entry (ENC-066) and a re-encryption job (ENC-062).
  - 4. An algorithm is never swapped in place under the same version field, because old data would then be read with the wrong primitive.
  - 5. The review runs when a standard is revised or a weakness is published, and the outcome is recorded even when the answer is `no change`.
  - 6. The HMAC-SHA1 row states that it exists only for interoperability with authenticator apps and is never used for our own signatures.
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-018, ENC-006, ENC-066.
- **Acceptance:**
  - [ ] Every algorithm in the codebase appears.
  - [ ] Each row names its version field.
  - [ ] A replacement path exists for each.
  - [ ] The HMAC-SHA1 limit is stated.
- **Test plan:** review checklist per release, manual script (grep for algorithm names and compare with the table).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 2 lists the free and open primitives with their licence status, which is the input for the inventory.
- **Baseline:** `[ ]` NOT BUILT: no agility table. `\bagility\b|cipherSuite` over both trees: 0. Control: `kdf:` fires in `packages/core/src/private-vault/key-ring.ts:27`, a record per key rather than a plan.
- **Arabic and RTL:** No interface text.

### ENC-087 Responding to a key compromise

- **Parent / sub-features:** children ENC-087.1 (device key), ENC-087.2 (vault), ENC-087.3 (provider)
- **What it does:** Each key type has a written response: what to revoke, what to rotate, what to tell the person, and what cannot be undone.
- **Rules and edge cases:**
  - 1. Device key: revoke the key (ENC-026), revoke its sessions, and tell the person which device it was.
  - 2. Vault: rotate the data key (ENC-063), re-wrap for every unlock path, and re-encrypt items (ENC-062); a copy already taken stays readable with the old key, and the message says so.
  - 3. Provider credentials: revoke at the provider, delete the stored ciphertext, and re-upload after a rotation.
  - 4. AI provider key: revoke at the provider, and the app deletes the local key on the next start after the person confirms.
  - 5. Each response has a checklist with the order of steps, because revoking before rotating avoids a window where the new key protects data the old key can still read.
  - 6. The person receives one message per event that names what changed and what they must do, with no more than three actions.
- **Data:** no table.
- **API and events:** uses the routes named in each step.
- **UI:** A compromise banner in settings that lists the steps and their state.
- **Repo placement:** this file plus the pages named in ENC-026, ENC-062 and ENC-063.
- **Dependencies:** ENC-026, ENC-062, ENC-063, PRM-078.
- **Acceptance:**
  - [ ] Each key type has a response.
  - [ ] Each response has an ordered checklist.
  - [ ] The message names what cannot be undone.
  - [ ] No message asks for more than three actions.
- **Test plan:** tabletop exercise on a fixture workspace, manual script (run the vault response end to end).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no compromise response plan. `compromisePlan|keyCompromise` over both trees: 0. Control: `rotateRecoveryKey` fires in `packages/core/src/private-vault/key-ring.ts:324`; nearest also `revoke` (`packages/core/src/publicapi/keys.ts:112`).
- **Arabic and RTL:** The message is authored in Arabic with the actions as a numbered list, so the order survives translation.

### ENC-088 Secure defaults audit

- **Parent / sub-features:** children ENC-088.1 (list), ENC-088.2 (review), ENC-088.3 (change control)
- **What it does:** Every security-relevant default in this folder is listed with its value, and a change to a default is a reviewed event rather than an incidental edit.
- **Rules and edge cases:**
  - 1. Defaults in scope: vault sync off, app lock scope `vault`, auto lock 5 minutes, encrypted backup on, at-rest off, analytics off, crash reports off, external sharing off, publishing off, break-glass off, retention values, iteration counts.
  - 2. Each row names the entry that owns the default, so a change is made in one place.
  - 3. A default change requires an audit event in the product for existing installs, because a silent default change is a silent policy change.
  - 4. The audit runs when a release changes any listed default, and the release note names it in plain words.
  - 5. A default that weakens a protection is refused in review unless the entry records why.
  - 6. The list is regenerated by reading the entries, not maintained by hand, and a mismatch fails a documentation test.
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file, tests `docs/product-spec/tests/defaults.test.mjs` (new, a documentation test that parses the table).
- **Dependencies:** ENC-054, ENC-055, ENC-041, PRM-056, PRM-113.
- **Acceptance:**
  - [ ] Every listed default has a row and an owning entry.
  - [ ] A change writes a product audit event.
  - [ ] A weakening default is refused without a recorded reason.
  - [ ] The table matches the entries.
- **Test plan:** documentation test, review checklist, manual script (change a default in a branch and confirm the test fails).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no defaults audit. `defaultsAudit|DEFAULTS_AUDIT` over both trees: 0. Control: `DEFAULT_PBKDF2_ITERATIONS` fires in `packages/core/src/sync-crypto.ts:19`; the nearest are the defaults themselves, that and `DEFAULT_RELOCK` (`packages/core/src/private-vault/relock.ts:20`).
- **Arabic and RTL:** No interface text; the release note wording that reaches people is translated separately in 13.

### ENC-089 Security copy review

- **Parent / sub-features:** children ENC-089.1 (claims), ENC-089.2 (both languages), ENC-089.3 (no guarantees)
- **What it does:** Every user-facing security sentence is reviewed against what the code does, in English and in Arabic, and a claim the code cannot back is removed rather than softened.
- **Rules and edge cases:**
  - 1. The reviewed surfaces: vault pages, lock screen, backup dialogs, settings security page, share dialogs and error sentences.
  - 2. A claim must map to an entry in this folder or to a test; a sentence with no mapping is removed.
  - 3. Forbidden words in copy: `unbreakable`, `military grade`, `hacker proof`, `fully secure`, `guaranteed`.
  - 4. The Arabic copy is reviewed by the same rule, because a weaker translation is still a claim.
  - 5. Every sentence that says what the app does not protect against must appear in both languages with the same list.
  - 6. The review is part of the translation batch in 13, not a separate later step.
- **Data:** no table.
- **API and events:** none.
- **UI:** the surfaces above.
- **Repo placement:** i18n catalogs under `apps/web/src/i18n/` (new), this file for the mapping table.
- **Dependencies:** ENC-068, ENC-047, PRM-020.
- **Acceptance:**
  - [ ] Every security sentence maps to an entry or a test.
  - [ ] The five forbidden words are absent from both catalogs.
  - [ ] The not-protected list matches across languages.
  - [ ] The review runs inside the translation batch.
- **Test plan:** catalog grep for the forbidden words in CI, review checklist per translation batch, manual script (read both languages side by side).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: copy review is named as a practice (`packages/core/src/usage/warnings.ts:64`) and appears as a test-plan item across folder 27. NOT BUILT: a security copy review; `copyReview` over both trees: 1 hit, that comment.
- **Arabic and RTL:** The Arabic catalog is authored rather than machine translated, and the not-protected list keeps the same number of items in both languages.
