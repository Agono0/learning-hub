# 27.18 Keys the service holds

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/backup/health/route.ts` exists and the import graph reaches it; `packages/core/tests/auth-member-sessions.test.ts` imports it; not driven in a browser.

The service holds keys of its own. These entries keep them separate from user keys and make their custody reviewable.

### ENC-170 What the service holds

- **Parent / sub-features:** children ENC-171 (separation), ENC-173 (rotation), ENC-176 (access)
- **What it does:** The service's own keys are listed with what each one protects, so a review can tell service keys from user keys without reading code.
- **Rules and edge cases:**
  - 1. Service keys: TLS certificate keys, database credentials, object store credentials, session signing keys, webhook signing keys per workspace, and the push service credentials.
  - 2. None of these can decrypt a user vault item, and the list says so in one line at the top.
  - 3. Each key row records where it lives, who can read it, its rotation period and what breaks if it leaks.
  - 4. Webhook signing keys are per workspace and are stored so the workspace can rotate its own (PRM-130), which makes them a hybrid case and the row says that.
  - 5. A new service key requires a row here in the same pull request that introduces it.
  - 6. The list is reviewed quarterly alongside the crypto agility review (ENC-086).
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file, `packages/core/src/secrets/index.ts` (new).
- **Dependencies:** ENC-086, PRM-127, PRM-078.
- **Acceptance:**
  - [ ] Six kinds of service key are listed.
  - [ ] The separation line is at the top.
  - [ ] Each row has four facts.
  - [ ] The webhook hybrid case is explained.
  - [ ] New keys need a row.
  - [ ] Quarterly review is scheduled.
- **Test plan:** review checklist, manual script (grep the secret store names against the table).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `KEYS_PER_WORKSPACE = 50`, `hashSecret`, `generateKey`, `parseKey`, `checkKey`, `auditSubject` (`packages/core/src/publicapi/keys.ts:39`, 42, 47, 56, 74, 98), and secrets read from the environment (`VAPID_PUBLIC_KEY`, `apps/web/src/server/handlers/push/route.ts:18`). NOT BUILT: a list.
- **Arabic and RTL:** No interface text.

### ENC-171 Service keys never mix with user keys

- **Parent / sub-features:** children ENC-171.1 (stores), ENC-171.2 (code paths), ENC-171.3 (check)
- **What it does:** Service keys live in the deployment secret store and user key material lives in the product database, and no code path reads both.
- **Rules and edge cases:**
  - 1. The secret store is read at process start and the values are held in memory, never written to the database.
  - 2. User key material is written to product tables by user actions and never to the secret store.
  - 3. A module that needs a service key imports the secrets module; a module that handles user keys never imports it, and a lint rule enforces the second half.
  - 4. A test asserts that the vault modules have no import of the secrets module.
  - 5. A backup of the product database therefore contains no service key, and a backup of the secret store contains no user data.
  - 6. An operator who needs both does so through two separate tools, which keeps a single mistake from exposing both.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/secrets/index.ts`, lint config, tests `packages/core/tests/vault-no-secrets-import.test.ts` (new).
- **Dependencies:** ENC-170, ENC-058, ENC-017.
- **Acceptance:**
  - [ ] Two separate stores with the stated direction.
  - [ ] Service keys never hit the database.
  - [ ] User keys never hit the secret store.
  - [ ] The lint rule exists.
  - [ ] The import test exists.
  - [ ] Backups stay separate.
- **Test plan:** the import test and lint rule in CI, manual script (read a database backup for secret-shaped values).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `assertCanMint` (`packages/core/src/publicapi/keys.ts:103`), `parseKey` (56), `checkKey` (74); `KeyMethod` keeps passphrase and recovery apart (`packages/core/src/private-vault/key-ring.ts:19`). NOT BUILT: a stated rule or test that a service key never wraps a vault key.
- **Arabic and RTL:** No interface text.

### ENC-172 Session signing keys

- **Parent / sub-features:** children ENC-172.1 (algorithm), ENC-172.2 (lifetime), ENC-172.3 (revocation)
- **What it does:** Session tokens are signed with a key that rotates on a schedule and can be revoked, and a revocation does not wait for a token to expire.
- **Rules and edge cases:**
  - 1. Signing uses HMAC-SHA256 with a key of at least 32 bytes from the secret store.
  - 2. Two keys are active at a time, current and previous, so a rotation does not sign everyone out.
  - 3. Rotation happens every 90 days (`proposal`) and the previous key is dropped 24 hours after the switch, which bounds the window for a stolen token.
  - 4. A revocation list holds the session ids ended by a security action (PRM-136) and is checked on every request.
  - 5. The revocation list is pruned when its entries are older than the longest token lifetime.
  - 6. A test asserts that a token signed with the dropped key is refused.
- **Data:** `session_revocations` (new): `session_id`, `revoked_at`, `reason`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/auth/session.ts` (new or existing).
- **Dependencies:** ENC-170, PRM-075, PRM-136.
- **Acceptance:**
  - [ ] HMAC-SHA256 with at least 32 bytes.
  - [ ] Two keys active during rotation.
  - [ ] 90 day rotation and a 24 hour overlap.
  - [ ] The revocation list is checked per request.
  - [ ] Pruning follows the token lifetime.
  - [ ] The dropped-key test exists.
- **Test plan:** the rotation test in CI, manual script (revoke a session and use the token).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no session signing key exists. `createHmac` and `crypto.subtle.sign` appear only in `packages/core/src/focus-lock/fallback-proof.ts:155` and `packages/core/src/leagues/signed.ts:243`. Nearest is `packages/core/src/auth/session.ts` (`sessionState` 89, `sessionLimits` 66), which models expiry, not signing.
- **Arabic and RTL:** No interface text.

### ENC-173 Rotating a service key

- **Parent / sub-features:** children ENC-173.1 (procedure), ENC-173.2 (overlap), ENC-173.3 (failure)
- **What it does:** Each service key has a written rotation procedure with an overlap window, and a failed rotation leaves the service running on the old key rather than broken.
- **Rules and edge cases:**
  - 1. The procedure is: write the new key, deploy with both, switch the reader, verify, then remove the old key after the overlap.
  - 2. The overlap is at least 24 hours for signing keys and at least one deploy cycle for credentials.
  - 3. A rotation that fails verification leaves the old key in place and raises an alert, and the new key is removed by the next run.
  - 4. Rotation is a recorded operation with the operator, the key name and the times, and the record holds no key value.
  - 5. The procedure for each key kind lives next to the key row in ENC-170.
  - 6. A rotation rehearsal runs once a year for each key kind, and the rehearsal result is recorded.
- **Data:** `key_rotations` (new): `id`, `key_name`, `operator`, `started_at`, `finished_at`, `result`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/secrets/rotate.ts` (new), runbook in this file.
- **Dependencies:** ENC-170, ENC-172, ENC-087.
- **Acceptance:**
  - [ ] Five step procedure.
  - [ ] Two overlap minimums.
  - [ ] A failure keeps the old key and alerts.
  - [ ] The record holds no key value.
  - [ ] Procedures sit next to the rows.
  - [ ] A yearly rehearsal is recorded.
- **Test plan:** rehearsal on a staging deployment, manual script (fail a rotation deliberately).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `rotationPlan` (`packages/core/src/publicapi/keys.ts:109`). NOT BUILT: a rotation record for a service key.
- **Arabic and RTL:** No interface text.

### ENC-174 Database credentials

- **Parent / sub-features:** children ENC-174.1 (scope), ENC-174.2 (roles), ENC-174.3 (network)
- **What it does:** The application connects with a role that cannot alter the schema or read the audit export tables it does not need, and the migration role is separate.
- **Rules and edge cases:**
  - 1. Two roles: `app` for runtime with DML on product tables, and `migrate` with DDL, used only by the migration job.
  - 2. The runtime role has no DDL rights, so a compromised app process cannot drop a table.
  - 3. The runtime role cannot read the secret store or the operator tables.
  - 4. Connections require TLS, and a connection without it is refused by the server configuration rather than by the client.
  - 5. The migration role's credential is available only to the migration job and is not present in the app container.
  - 6. A test asserts that the app role cannot run DDL.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** deployment configuration, `packages/core/src/db/roles.sql` (new).
- **Dependencies:** ENC-170, ENC-171.
- **Acceptance:**
  - [ ] Two roles with the stated split.
  - [ ] No DDL for the runtime role.
  - [ ] Operator tables are not readable at runtime.
  - [ ] TLS is enforced server side.
  - [ ] The migration credential is absent from the app.
  - [ ] The DDL test exists.
- **Test plan:** the DDL test in CI, manual script (connect as the app role and attempt a create).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no credentials module. Nearest are `DEVICE_LOCAL_TABLES` (`packages/db/src/backup.ts:89`), which names what a backup may not carry, and `packages/db/src/migrations/index.ts`.
- **Arabic and RTL:** No interface text.

### ENC-175 Backups of the service's own data

- **Parent / sub-features:** children ENC-175.1 (scope), ENC-175.2 (encryption), ENC-175.3 (restore test)
- **What it does:** Service backups are encrypted with a key the service holds, kept in the workspace's region, and restored in a test every quarter.
- **Rules and edge cases:**
  - 1. The backup covers product tables, and vault ciphertext is included as ciphertext, which changes nothing about who can read it.
  - 2. Backups are encrypted with a key from the secret store, distinct from any user key.
  - 3. Backups stay in the region (PRM-224) and are not replicated across regions by the service.
  - 4. A quarterly restore test restores into a scratch deployment and runs a row count and a sample read.
  - 5. The restore test result is recorded with counts and the time, and a failure blocks the next release.
  - 6. The backup key rotates on the same schedule as the other service keys, and an old backup stays readable with the old key until it expires.
- **Data:** backup storage.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** deployment configuration, runbook in this file.
- **Dependencies:** ENC-170, PRM-224, ENC-173.
- **Acceptance:**
  - [ ] Ciphertext is backed up as ciphertext.
  - [ ] The backup key is distinct and in the secret store.
  - [ ] Backups stay in region.
  - [ ] A quarterly restore test runs with counts.
  - [ ] A failure blocks release.
  - [ ] Old backups stay readable through rotation.
- **Test plan:** the quarterly restore rehearsal, manual script (read a restore record).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `BACKUP_VERSION`, `backupFileSchema`, `assertBackupChecksum` (`packages/db/src/backup.ts:26`, 38, 71), `packages/db/src/backup-rotation.ts`, `packages/db/src/backup-manifest.ts`, `apps/web/src/server/handlers/backup/health/route.ts` (`GET` 92, `POST` 99). NOT BUILT: a recorded restore test.
- **Arabic and RTL:** No interface text.

### ENC-176 Who can read a service key

- **Parent / sub-features:** children ENC-176.1 (access list), ENC-176.2 (review), ENC-176.3 (logging)
- **What it does:** Each service key has a named access list of roles, the list is reviewed quarterly, and every read of a key at runtime is a startup event that is logged.
- **Rules and edge cases:**
  - 1. The access list is a role list, not a person list, and it lives with the key row.
  - 2. A person needing a key uses a role, and the role assignment is what is audited.
  - 3. Quarterly review checks the list against actual usage and removes roles that no longer read the key.
  - 4. Runtime reads happen at process start only, and a read at any other time is a defect; the secrets module logs a warning if it is asked after startup.
  - 5. The warning contains the key name and the caller module, never the value.
  - 6. A test asserts that no route handler calls the secrets module.
- **Data:** the table in ENC-170.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/secrets/index.ts`, tests `packages/core/tests/secrets-startup-only.test.ts` (new).
- **Dependencies:** ENC-170, ENC-171, PRM-123.
- **Acceptance:**
  - [ ] Access lists are by role.
  - [ ] Role assignment is audited.
  - [ ] Quarterly review removes unused roles.
  - [ ] Reads are startup only.
  - [ ] The warning names the caller and not the value.
  - [ ] The handler test exists.
- **Test plan:** the handler test in CI, manual script (call the secrets module from a route in a branch).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/secrets/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no access list. Nearest are the environment reads (`apps/web/src/server/handlers/push/route.ts:18`) and `GuardRole` (`packages/core/src/permissions/guard.ts:9`).
- **Arabic and RTL:** No interface text.

### ENC-177 Push service credentials

- **Parent / sub-features:** children ENC-177.1 (scope), ENC-177.2 (payload), ENC-177.3 (leak)
- **What it does:** Push credentials are per platform and per environment, and a leaked push credential cannot read anything, since the payloads carry no content by default.
- **Rules and edge cases:**
  - 1. One credential set per platform per environment, so a staging credential cannot send to production devices.
  - 2. The payload shape is the one in PRM-180, and content appears only when the person enabled previews.
  - 3. A leaked credential could send messages but could not read data, and the entry states that limit.
  - 4. Revocation is a rotation of the credential plus a purge of the device endpoints registered under it, which the rotation runbook includes.
  - 5. The credential is in the secret store and never in the app bundle.
  - 6. A test asserts that the app bundle contains no push credential string.
- **Data:** `push_endpoints` (per PRM-063).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/notifications/push.ts`, tests `packages/core/tests/bundle-no-credentials.test.ts` (new).
- **Dependencies:** ENC-170, PRM-180, PRM-063.
- **Acceptance:**
  - [ ] Per platform and environment credentials.
  - [ ] Payloads follow the notification shape.
  - [ ] The leak limit is stated.
  - [ ] Rotation includes an endpoint purge.
  - [ ] No credential in the bundle.
  - [ ] The bundle test exists.
- **Test plan:** the bundle test in CI, manual script (rotate a staging credential).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: VAPID keys from the environment (`apps/web/src/server/handlers/push/route.ts:18`), `savePushSubscription` and `deletePushSubscription` from `@learning-hub/db` (10). NOT BUILT: an ownership or rotation record.
- **Arabic and RTL:** No interface text.

### ENC-178 Operator access is recorded

- **Parent / sub-features:** children ENC-178.1 (events), ENC-178.2 (content), ENC-178.3 (review)
- **What it does:** Every operator action that touches a service key or a production database is recorded with the actor, the key name and the reason, and the record is reviewed monthly.
- **Rules and edge cases:**
  - 1. Recorded actions: key read outside startup, key rotation, credential change, migration run, and any direct database write.
  - 2. The record holds the actor, the key or table name, the reason and the time, and no value.
  - 3. The monthly review looks for actions without a reason and for actions outside a change window.
  - 4. A finding is answered in writing and the answer is attached to the record.
  - 5. The records are readable by the operator role only, and they are included in the yearly transparency counts (PRM-219).
  - 6. A test asserts that the rotation script writes a record before it changes a key.
- **Data:** `operator_actions` (new): `id`, `actor`, `action`, `target`, `reason`, `at`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/secrets/audit.ts` (new).
- **Dependencies:** ENC-173, ENC-176, PRM-219.
- **Acceptance:**
  - [ ] Five actions are recorded.
  - [ ] Four fields, no values.
  - [ ] The monthly review has two checks.
  - [ ] Findings get written answers.
  - [ ] Records are operator-only and counted yearly.
  - [ ] The order test exists.
- **Test plan:** the order test in CI, manual script (rotate a key and read the record).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/operator/audit/route.ts`, `packages/core/src/operator/console.ts`, `packages/core/src/secrets/audit.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no operator record. Nearest is `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:11`), which records vault actions, not operator ones.
- **Arabic and RTL:** No interface text.

### ENC-179 A service key leak is an incident

- **Parent / sub-features:** children ENC-179.1 (classification), ENC-179.2 (response), ENC-179.3 (notice)
- **What it does:** A leaked service key follows the incident path, and whether people are told depends on what the key could reach, which the entry states per key kind.
- **Rules and edge cases:**
  - 1. A leaked TLS key, database credential or session signing key is a confirmed incident with notice under PRM-218.
  - 2. A leaked push credential is an incident without a person notice unless previews were on, since the payload carries content only then.
  - 3. A leaked webhook signing key is the workspace's own rotation (PRM-130) and is handled as a workspace event, not a platform incident.
  - 4. Response for a platform key: rotate, revoke sessions signed with it, review operator records, and record the timeline.
  - 5. No service key leak can expose vault plaintext, and the notice says that plainly so people are not told to change something that would not help.
  - 6. The classification table is reviewed with the incident console (PRM-218) each release.
- **Data:** `incidents` (per PRM-218).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file, `packages/core/src/privacy/incidents.ts`.
- **Dependencies:** ENC-170, ENC-172, PRM-218, PRM-130.
- **Acceptance:**
  - [ ] Three kinds are platform incidents.
  - [ ] The push case depends on previews.
  - [ ] Webhook keys are workspace events.
  - [ ] Four response steps.
  - [ ] The vault-plaintext statement is in the notice.
  - [ ] The table is reviewed per release.
- **Test plan:** tabletop exercise with a fixture key, review of the classification table.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/privacy/incidents.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no classification. Nearest are `redactCrashText` (`packages/core/src/logging/scrub.ts:42`) and `docs/LIMITATIONS.md`.
- **Arabic and RTL:** The notice sentence about vault contents is one Arabic line with no jargon.
