# 27.21 Schema changes under encryption

**Status:** reachable - `packages/core/src/ink/index.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A local database that holds ciphertext still needs migrations. These entries cover changing the shape without losing the ability to read what is already stored.

### ENC-200 Two kinds of schema change

- **Parent / sub-features:** children ENC-201 (plaintext), ENC-202 (payload), ENC-205 (failure)
- **What it does:** A change to a plaintext column and a change to the encrypted payload are handled differently, and the rule for each is stated so a migration is written the right way.
- **Rules and edge cases:**
  - 1. A plaintext change is a normal database migration: add, backfill, drop, with a version number assigned at implementation.
  - 2. A payload change is not a database migration; it is a payload version bump with a reader that handles both versions (ENC-006).
  - 3. A migration never rewrites ciphertext in place, because the app cannot re-encrypt on the server and a local rewrite must be done by the client with the key present.
  - 4. A client-side payload upgrade runs lazily, on the next unlock that touches the item, and records the upgrade in the local log.
  - 5. The two kinds are labelled in the migration list so a reviewer can see which is which.
  - 6. A test asserts that no migration file references a vault payload column.
- **Data:** the migration list in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/db/migrations/` (existing), `packages/core/src/vault/payload-version.ts` (new).
- **Dependencies:** ENC-006, ENC-066, ENC-032.
- **Acceptance:**
  - [ ] Plaintext changes are migrations.
  - [ ] Payload changes are version bumps.
  - [ ] No in-place ciphertext rewrite.
  - [ ] Payload upgrades are lazy and logged.
  - [ ] The two kinds are labelled.
  - [ ] The no-payload-migration test exists.
- **Test plan:** the test in CI, manual script (read the migration list).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the vault has no payload version. The only payload version in the tree is `INK_PAYLOAD_VERSION` at `packages/core/src/ink/index.ts:34`, which is the ink format and unrelated. Migrations live in `packages/db/src/migrations/` (231 files) and are plaintext schema steps, so there is no second kind of change for the rule to distinguish.
- **Arabic and RTL:** No interface text.

### ENC-201 Adding a plaintext column beside ciphertext

- **Parent / sub-features:** children ENC-201.1 (allowed), ENC-201.2 (forbidden), ENC-201.3 (review)
- **What it does:** A new plaintext column on a vault table is allowed only when it holds an id, a time or a count, and never a value, a title or a kind.
- **Rules and edge cases:**
  - 1. Allowed types: item id, device id, timestamps, part counts, sizes and hashes.
  - 2. Forbidden: any string column that could hold user content, any enum that would reveal a kind, and any column derived from plaintext.
  - 3. The migration that adds an allowed column carries a comment naming which allowed type it is.
  - 4. A reviewer checks the column against ENC-160's list before approving.
  - 5. A column added for debugging is refused, since debugging columns become permanent.
  - 6. A test asserts that the vault tables' string columns are exactly the id and hash columns on the allowed list.
- **Data:** the vault tables.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/db/schema.ts`, tests `packages/core/tests/vault-columns.test.ts` (new).
- **Dependencies:** ENC-160, ENC-200, ENC-169.
- **Acceptance:**
  - [ ] Six allowed types.
  - [ ] Three forbidden kinds.
  - [ ] The migration comment names the type.
  - [ ] Review checks against the inference list.
  - [ ] Debug columns are refused.
  - [ ] The column test exists.
- **Test plan:** the column test in CI, manual script (add a column and watch the test fail).
- **Sources:** our design.
- **Baseline:** `[~]` half built: the list and the finder exist (`PLAINTEXT_COLUMN_NAMES` at `packages/core/src/vault/metadata.ts:32`, `findPlaintextColumns` at `:47`) and a test covers them at `packages/core/tests/vault-metadata.test.ts:50`. What is missing is the test over the real schema: the existing test hands the finder a hand written column list, so a new column added to `packages/db/src/schema.ts` would not be caught.
- **Arabic and RTL:** No interface text.

### ENC-202 Bumping the payload version

- **Parent / sub-features:** children ENC-202.1 (procedure), ENC-202.2 (reader), ENC-202.3 (writer)
- **What it does:** A payload change adds a new version, keeps a reader for the previous one, and writes only the new version after the release that introduced it.
- **Rules and edge cases:**
  - 1. Procedure: add the new version, add the reader, keep the old reader for at least two releases, then remove the old reader.
  - 2. The writer switches to the new version in the release that adds it, so new writes are already upgraded.
  - 3. A payload with an unknown version is refused with `unsupported_version` (ENC-123), never guessed.
  - 4. The removal of an old reader is a release note item, since a device that has not synced since may still hold old payloads.
  - 5. The local upgrade rewrites an item only when the person edits it, so a large vault does not rewrite on upgrade.
  - 6. A test covers reading version N-1 and writing version N in the same run.
- **Data:** payload version inside the ciphertext.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/payload-version.ts`.
- **Dependencies:** ENC-200, ENC-006, ENC-123.
- **Acceptance:**
  - [ ] The four step procedure.
  - [ ] The writer switches immediately.
  - [ ] Unknown versions are refused.
  - [ ] Removing a reader is noted in release notes.
  - [ ] Upgrades happen on edit only.
  - [ ] The mixed-version test exists.
- **Test plan:** the mixed test in CI, manual script (open a version N-1 fixture and edit it).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: one payload version is not one version, it is none. Nothing in the vault payload carries a version field, so there is no previous reader to keep and no new version to write.
- **Arabic and RTL:** No interface text.

### ENC-203 Migrating the key derivation on a local database

- **Parent / sub-features:** children ENC-203.1 (trigger), ENC-203.2 (order), ENC-203.3 (interrupt)
- **What it does:** When the KDF parameters rise, an existing install upgrades on the next successful unlock, and an interrupted upgrade leaves the old record usable.
- **Rules and edge cases:**
  - 1. The upgrade runs after a successful unlock with the old parameters, since the plaintext key is only available then.
  - 2. Order: derive the new key, verify it by decrypting a canary item, write the new unlock record, then mark the old record superseded.
  - 3. An interruption before the new record is written leaves the old record in force, so the next unlock uses the old parameters again.
  - 4. An interruption after the new record is written but before the marker leaves both records, and the reader accepts either.
  - 5. The upgrade is recorded in the local log with the parameter counts and no key.
  - 6. A test interrupts at each of the four points and asserts that unlock still works.
- **Data:** `vault_lock` records, local log.
- **API and events:** none.
- **UI:** A one-time line after a successful upgrade.
- **Repo placement:** `packages/core/src/vault/kdf-upgrade.ts` (new).
- **Dependencies:** ENC-066, ENC-040, ENC-003.
- **Acceptance:**
  - [ ] The upgrade runs after a successful unlock.
  - [ ] Four ordered steps with a canary check.
  - [ ] An early interruption keeps the old record.
  - [ ] A late interruption leaves both readable.
  - [ ] The log records counts only.
  - [ ] The four interruption tests exist.
- **Test plan:** the interruption tests in CI, manual script (raise the parameter count and unlock).
- **Sources:** our design; the iteration bounds in `packages/core/src/sync-crypto.ts` are the values this upgrade moves between.
- **Baseline:** `[~]` built for the key ring and not for a database record: `isOutdated` at `packages/core/src/private-vault/key-ring.ts:366`, `upgradeOffer` at `:377` and `upgradePassphraseSlot` at `:395` rewrite a slot only after `verifySlot` at `:354` decrypts it with the old parameters, and the cost is capped by `MAX_ITERATIONS` at `:22`. What does not exist is the local database KDF record this entry describes, because the parameters live on the slot (`WrappedSlot.iterations` at `:28`) and not on a database, so an interrupted upgrade is a slot that was never replaced rather than a record to repair.
- **Arabic and RTL:** The one-time line is one Arabic sentence.

### ENC-204 Migrating while the vault is locked

- **Parent / sub-features:** children ENC-204.1 (allowed), ENC-204.2 (blocked), ENC-204.3 (message)
- **What it does:** A plaintext migration runs whether or not the vault is locked, and a payload migration waits for an unlock without blocking the app.
- **Rules and edge cases:**
  - 1. Plaintext migrations run at app start before any screen renders, and a failure stops the app with a message and a support link.
  - 2. Payload work is queued and runs after the next unlock, with a count of pending items shown on the vault surface.
  - 3. A queued payload item is readable in its old version while pending, since the reader supports both.
  - 4. The queue survives an app restart and is stored in a plaintext table with item ids only.
  - 5. A person can dismiss the pending count, and it reappears after 7 days if items are still pending.
  - 6. A test asserts that the app starts and reads items with a pending queue of 100.
- **Data:** `vault_upgrade_queue` (new): `item_id`, `from_version`, `queued_at`.
- **API and events:** none.
- **UI:** The pending count on the vault surface.
- **Repo placement:** `packages/core/src/vault/kdf-upgrade.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-202, ENC-200, ENC-031.
- **Acceptance:**
  - [ ] Plaintext migrations run at start.
  - [ ] Payload work waits for unlock.
  - [ ] Old versions stay readable while pending.
  - [ ] The queue survives restart.
  - [ ] The count reappears after 7 days.
  - [ ] The 100 item test exists.
- **Test plan:** the queue test in CI, manual script (queue items and restart).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no queue and nothing waits for an unlock. The unlock paths are `unlockWithPassphrase` at `packages/core/src/private-vault/key-ring.ts:233` and `unlockWithRecovery` at `:244`, and neither queues work.
- **Arabic and RTL:** The pending count uses the Arabic plural form.

### ENC-205 A migration that fails

- **Parent / sub-features:** children ENC-205.1 (rollback), ENC-205.2 (report), ENC-205.3 (no data loss)
- **What it does:** A failed plaintext migration rolls back in one transaction, and a failed payload upgrade leaves the item in its old version rather than half-upgraded.
- **Rules and edge cases:**
  - 1. Every plaintext migration runs in one transaction, so a failure leaves the schema as it was.
  - 2. A payload upgrade writes the new payload first and deletes the old one only after the write succeeds, so a failure leaves the old payload readable.
  - 3. A failure is recorded locally with the migration name and the error code, never with a payload.
  - 4. Three failures of the same migration stop retrying and show a support link with the diagnostics bundle action (ENC-141).
  - 5. A failed migration does not corrupt the version marker, so the next start retries the same migration.
  - 6. A test forces a failure in each kind and asserts that data is readable afterward.
- **Data:** migration version marker, local log.
- **API and events:** none.
- **UI:** The support link after three failures.
- **Repo placement:** `packages/core/src/db/migrate.ts` (existing), `packages/core/src/vault/kdf-upgrade.ts`.
- **Dependencies:** ENC-200, ENC-203, ENC-141.
- **Acceptance:**
  - [ ] Plaintext migrations are transactional.
  - [ ] The new payload is written before the old is deleted.
  - [ ] Failures record a name and a code.
  - [ ] Three failures stop retries and show support.
  - [ ] The version marker stays correct.
  - [ ] The forced-failure tests exist.
- **Test plan:** the forced-failure tests in CI, manual script (corrupt a fixture payload).
- **Sources:** our design.
- **Baseline:** `[~]` the plaintext half is built and the payload half is not: `runMigrations` in `packages/db/src/migrations/runner.ts` runs each migration in its own `BEGIN IMMEDIATE` transaction together with its bookkeeping row (`:111-119`), so a crash cannot record a half applied step and two writers serialize on the write lock. What is missing is the payload upgrade the entry also describes, which needs the payload version that does not exist.
- **Arabic and RTL:** The support link label is two Arabic words.

### ENC-206 Restoring an old backup into a new app version

- **Parent / sub-features:** children ENC-206.1 (read), ENC-206.2 (upgrade), ENC-206.3 (refusal)
- **What it does:** A backup from an older app version restores into a newer one, and its payloads are upgraded lazily like any other.
- **Rules and edge cases:**
  - 1. The restore accepts any backup version the app still has a reader for (ENC-202).
  - 2. Restored items enter the upgrade queue and are readable in their old version immediately.
  - 3. The restore reports the number of items queued for upgrade.
  - 4. A backup version newer than the app is refused with `unsupported_version` and nothing is written (ENC-123).
  - 5. A backup from a version whose reader was removed is refused with a message naming the minimum app version, and the file is untouched.
  - 6. A test restores a two-version-old fixture and reads an item before any upgrade runs.
- **Data:** `backups` per ENC-050, `vault_upgrade_queue`.
- **API and events:** the restore route.
- **UI:** The queued count after a restore.
- **Repo placement:** `packages/core/src/db/backup.ts`, `packages/core/src/vault/kdf-upgrade.ts`.
- **Dependencies:** ENC-050, ENC-202, ENC-053.
- **Acceptance:**
  - [ ] Any version with a reader restores.
  - [ ] Restored items are queued and readable.
  - [ ] The queued count is reported.
  - [ ] Newer versions are refused.
  - [ ] Removed readers name the minimum version.
  - [ ] The old-fixture test exists.
- **Test plan:** the fixture test in CI, manual script (restore an old backup).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: with no payload version there is nothing to upgrade lazily on restore, and a restore has no version step to run.
- **Arabic and RTL:** The minimum-version message names a version number and one Arabic sentence.

### ENC-207 Integrity check after a migration

- **Parent / sub-features:** children ENC-207.1 (check), ENC-207.2 (scope), ENC-207.3 (outcome)
- **What it does:** After a plaintext migration the app checks a sample of items against their stored hashes, and a mismatch stops the app rather than serving damaged data.
- **Rules and edge cases:**
  - 1. The check samples 20 items and verifies the stored payload hash for each.
  - 2. It runs once after a migration that touched a vault table and not on every start.
  - 3. A mismatch shows a blocking screen with the item count affected and the restore path (ENC-052).
  - 4. The check never decrypts, since it compares stored hashes, so it works while locked.
  - 5. The result is recorded locally with the migration name and the counts.
  - 6. A test corrupts a sampled row and asserts the blocking screen appears.
- **Data:** `vault_items.payload_hash` (new column).
- **API and events:** none.
- **UI:** The blocking screen with the restore action.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-200, ENC-056, ENC-052.
- **Acceptance:**
  - [ ] 20 item sample.
  - [ ] Runs only after a vault table migration.
  - [ ] A mismatch blocks with counts and a restore path.
  - [ ] No decryption is needed.
  - [ ] The result is recorded.
  - [ ] The corruption test exists.
- **Test plan:** the corruption test in CI, manual script (run a migration and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no integrity check in `packages/core/src/vault/` and no stored item hash to compare a sample against.
- **Arabic and RTL:** The blocking screen is Arabic with the count and one action.

### ENC-208 The migration list is reviewed with the payload rules

- **Parent / sub-features:** children ENC-208.1 (review), ENC-208.2 (labels), ENC-208.3 (test)
- **What it does:** A pull request that adds a migration is reviewed against the payload rules in this folder, and the review is recorded in the pull request.
- **Rules and edge cases:**
  - 1. The pull request template asks whether the migration touches a vault table and which kind it is.
  - 2. A migration touching a vault table requires the metadata line from ENC-169.
  - 3. The reviewer checks the column rules (ENC-201) and the version rules (ENC-202) before approving.
  - 4. A migration that adds a plaintext column without the metadata line is a review failure, not a discussion.
  - 5. A documentation test asserts that every migration file mentioning a vault table has a matching entry in this folder.
  - 6. The list of migration files and their kinds is printed by a script for the reviewer.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/pull_request_template.md`, `docs/product-spec/tests/migrations.test.mjs` (new).
- **Dependencies:** ENC-200, ENC-201, ENC-169.
- **Acceptance:**
  - [ ] The template asks two questions.
  - [ ] Vault migrations need the metadata line.
  - [ ] Two rule sets are checked.
  - [ ] A missing metadata line fails review.
  - [ ] The documentation test exists.
  - [ ] A script prints the migration kinds.
- **Test plan:** the documentation test in CI, manual script (add a migration and watch the test).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the pull request template has the migration line at `.github/pull_request_template.md:32` and no payload review step, and nothing under `docs/product-spec/tests/` reads migrations.
- **Arabic and RTL:** No interface text.

### ENC-209 Undoing a payload version bump

- **Parent / sub-features:** children ENC-209.1 (when), ENC-209.2 (procedure), ENC-209.3 (limits)
- **What it does:** A payload version bump can be reverted before the old reader is removed, and after that point the revert is a data loss rather than an undo.
- **Rules and edge cases:**
  - 1. Reverting means the writer goes back to the old version and the new reader stays, so both versions remain readable.
  - 2. A revert is allowed while the new version has been in release for fewer than two releases.
  - 3. After the old reader is removed, a revert would make new payloads unreadable on older installs, and the release note says so.
  - 4. The revert is recorded in the migration list with the reason.
  - 5. Items already written in the new version stay readable through the retained reader, so a revert does not require rewriting data.
  - 6. A test asserts that after a revert, a payload written in the new version is still readable.
- **Data:** the migration list.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/payload-version.ts`.
- **Dependencies:** ENC-202, ENC-205, ENC-200.
- **Acceptance:**
  - [ ] Revert keeps both readers.
  - [ ] Allowed within two releases.
  - [ ] After reader removal, the release note states the loss.
  - [ ] The revert is recorded with a reason.
  - [ ] No data rewrite is needed.
  - [ ] The revert test exists.
- **Test plan:** the revert test in CI, manual script (revert and read a new-version payload).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: with no payload version there is no bump to revert, so the point after which a revert becomes data loss cannot exist yet.
- **Arabic and RTL:** No interface text.
