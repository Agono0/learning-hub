# 27.6 Backup and at-rest storage

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/settings/storage/page.tsx` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Backup is implemented in `packages/db/src/backup.ts`: `BACKUP_VERSION = 1`, `backupFileSchema`, `DEVICE_LOCAL_TABLES`, `KNOWN_TABLES`, `foreignKeyParents`, `topologicalOrder`, `backupAll`, `restoreAll` and `normalizeBackupValue`. The entries here fix the rules that keep a restore from importing someone else's device state.

**Citation check, 2026-12-02, main d1fefbaea:** 2 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-050 Backup file shape and version

- **Parent / sub-features:** children ENC-051 (device-local tables), ENC-052 (restore order), ENC-056 (manifest)
- **What it does:** A backup is one JSON document with a version, a creation time, a table map and per-table row arrays. The version is checked before anything is written.
- **Rules and edge cases:**
  - 1. `BACKUP_VERSION` is 1 and `backupFileSchema` validates the document.
  - 2. A document with an unknown version is refused with `unsupported_backup_version` and the file is not modified.
  - 3. The document has no device id, no account id and no host name, so a shared backup does not identify its author.
  - 4. A table that is not in `KNOWN_TABLES` is refused, so a crafted file cannot create a table.
  - 5. An empty table is written as an empty array, never omitted, so a restore knows the difference between `no rows` and `not included`.
  - 6. The file is UTF-8 JSON with sorted keys at the top level, which makes two backups of the same data byte-comparable for support.
- **Data:** `BackupFile` interface and `backupFileSchema` in `packages/db/src/backup.ts`.
- **API and events:** `backupAll(database)` returns the document; `restoreAll(data, database)` consumes it.
- **UI:** Backup screen with a summary of table counts before the download starts.
- **Repo placement:** db `packages/db/src/backup.ts`, handler `apps/web/src/server/handlers/backup/route.ts` (existing), tests `packages/db/tests/backup-shape.test.ts` (new).
- **Dependencies:** ENC-054, ENC-056.
- **Acceptance:**
  - [ ] The version is checked before any write.
  - [ ] Unknown tables are refused.
  - [ ] Empty tables are present.
  - [ ] The document carries no identifier.
- **Test plan:** unit (version refusal, unknown table, empty table), handler (export then import), UI (counts), manual script (hand-edit the version).
- **Sources:** our design; `BACKUP_VERSION`, `backupFileSchema` and `KNOWN_TABLES` are read from `packages/db/src/backup.ts`.
- **Baseline:** `[x]` the version, schema and table set exist.
- **Arabic and RTL:** Table names stay English; the summary labels are translated and the counts use locale digits.

### ENC-051 Device-local tables never travel

- **Parent / sub-features:** children ENC-051.1 (list), ENC-051.2 (empty export), ENC-051.3 (restore refusal)
- **What it does:** Four tables are device local and are exported empty: `sync_configs`, `focus_bridge`, `online_identity` and `push_subscriptions`. A restore ignores any rows for them.
- **Rules and edge cases:**
  - 1. `backupAll` writes these tables as empty arrays.
  - 2. `restoreAll` skips incoming rows for them even when a hand-edited file contains some.
  - 3. `online_identity` holds the private key, so importing a foreign row would let one device act as another.
  - 4. `push_subscriptions` holds endpoints and auth keys, so importing one would send this user's reminders to another device.
  - 5. `sync_configs` holds provider settings, which are device specific by design.
  - 6. A new table must be added to `DEVICE_LOCAL_TABLES` or to an explicit sync allowlist, and a test fails when a table is in neither.
- **Data:** `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts`.
- **API and events:** inside `backupAll` and `restoreAll`.
- **UI:** The backup summary shows `4 device settings tables are not included` with an expander naming them in plain words.
- **Repo placement:** db `packages/db/src/backup.ts`, tests `packages/db/tests/backup-device-local.test.ts` (new).
- **Dependencies:** ENC-050, PRM-077, PRM-063.
- **Acceptance:**
  - [ ] The four tables export empty.
  - [ ] A hand-edited row for them is ignored.
  - [ ] A table in neither list fails a test.
  - [ ] The summary names the exclusions.
- **Test plan:** unit (export, hand-edited restore), UI (summary), manual script (add a row to a backup file and restore).
- **Sources:** our design; the list and the reasons are in the comment above `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts`.
- **Baseline:** `[x]` the list and the skip behavior exist.
- **Arabic and RTL:** The expander names the tables in Arabic descriptions rather than raw table names, and the raw names appear in an LTR code span.

### ENC-052 Restore order and validation

- **Parent / sub-features:** children ENC-052.1 (topological order), ENC-052.2 (value normalization), ENC-052.3 (atomicity)
- **What it does:** A restore inserts tables in foreign key order, normalizes each value to the column type, and runs in one transaction so a failed restore leaves the database untouched.
- **Rules and edge cases:**
  - 1. `foreignKeyParents` and `topologicalOrder` compute the insert order; a cycle is refused with `cyclic_tables`.
  - 2. `normalizeBackupValue` converts a stored value to the column's expected type and refuses a value it cannot convert, naming the table and column.
  - 3. The whole restore is one transaction; a refusal rolls back every table.
  - 4. A row with a missing required column is refused rather than filled with a default.
  - 5. A restore never runs a migration; a backup from an older schema is refused with the two versions named.
  - 6. The restore result reports counts per table, and the UI shows them after success.
- **Data:** functions in `packages/db/src/backup.ts`.
- **API and events:** `restoreAll` returns `RestoreResult`.
- **UI:** Restore dialog with a preview of per-table counts and a result screen with the same counts.
- **Repo placement:** db `packages/db/src/backup.ts`, component `apps/web/src/components/RestoreDialog.tsx` (new), tests `packages/db/tests/backup-restore.test.ts` (new).
- **Dependencies:** ENC-050, ENC-053.
- **Acceptance:**
  - [ ] Insert order follows foreign keys.
  - [ ] A bad value names the table and column.
  - [ ] A refusal rolls back everything.
  - [ ] A missing required column is refused.
- **Test plan:** unit (order, bad value, rollback), handler (restore an old-schema file), UI (counts), manual script (corrupt one row).
- **Sources:** our design; `topologicalOrder`, `normalizeBackupValue` and `restoreAll` exist in `packages/db/src/backup.ts`.
- **Baseline:** `[x]` the ordering, normalization and restore functions exist.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/components/RestoreDialog.tsx` does not resolve. The functions the entry describes (restoreAll, topologicalOrder, normalizeBackupValue) exist in `packages/db/src/backup.ts`.
- **Arabic and RTL:** The refusal names a table and column in LTR code spans inside a translated sentence.

### ENC-053 Restoring into a database that already has data

- **Parent / sub-features:** children ENC-053.1 (replace), ENC-053.2 (merge), ENC-053.3 (keep local)
- **What it does:** A restore asks one question before writing: replace everything, merge by id, or cancel. The default is merge, because replace destroys local work that may be newer.
- **Rules and edge cases:**
  - 1. Replace deletes all rows in `KNOWN_TABLES` first, in reverse foreign key order, then restores.
  - 2. Merge inserts rows whose id is absent and keeps the local row when both exist, unless the incoming `updated_at` is newer and the table has that column.
  - 3. A table without `updated_at` always keeps the local row on a conflict, and the result reports the conflict count.
  - 4. Cancel writes nothing.
  - 5. The dialog states which rows will be lost under replace, by table count.
  - 6. A restore never touches `DEVICE_LOCAL_TABLES` in any mode.
- **Data:** no new table.
- **API and events:** `restoreAll` takes a `mode` of `replace` or `merge`.
- **UI:** Three-option dialog with counts and a `Replace` action behind a second confirmation.
- **Repo placement:** db `packages/db/src/backup.ts`, component `apps/web/src/components/RestoreDialog.tsx`, tests `packages/db/tests/backup-merge.test.ts` (new).
- **Dependencies:** ENC-052, ENC-051.
- **Acceptance:**
  - [ ] The default is merge.
  - [ ] Replace deletes in reverse order.
  - [ ] Conflicts without `updated_at` keep the local row.
  - [ ] Device-local tables are never touched.
- **Test plan:** unit (merge, replace, conflict counts), handler (restore twice), UI (three options), manual script (merge a backup from another device).
- **Sources:** our design.
- **Baseline:** `[~]` `restoreAll` exists; `[ ]` there is no mode parameter or merge policy.
- **Arabic and RTL:** The option labels are translated and each carries its consequence sentence, so the choice does not rely on a single word.

### ENC-054 Encrypted backup is the default

- **Parent / sub-features:** children ENC-054.1 (default), ENC-054.2 (plaintext option), ENC-054.3 (passphrase gate)
- **What it does:** A backup is encrypted with the envelope from 27.1 unless the person explicitly chooses a plain file, and the plain choice requires a confirmation that names what it exposes.
- **Rules and edge cases:**
  - 1. The backup screen offers `Encrypted` first and preselects it.
  - 2. A plain backup requires a typed confirmation of the word `unencrypted` and states that the file contains all page text.
  - 3. An encrypted backup requires a passphrase of at least 12 characters (ENC-002) and a confirmation.
  - 4. The encrypted file is named `backup-<date>.lhbackup` and the plain one `backup-<date>.json`, so the two are not confused.
  - 5. A plain backup is never the default after a failed encrypted attempt; the screen keeps the encrypted option selected.
  - 6. The settings page shows the last backup type and date.
- **Data:** no table; the file on disk.
- **API and events:** `encryptSyncPayload` over the JSON document.
- **UI:** Two option cards with the consequences listed under each.
- **Repo placement:** db `packages/db/src/backup.ts`, core `packages/core/src/sync-crypto.ts`, component `apps/web/src/components/BackupDialog.tsx` (new).
- **Dependencies:** ENC-001, ENC-002, ENC-050.
- **Acceptance:**
  - [ ] Encrypted is preselected.
  - [ ] Plain requires the typed word.
  - [ ] File names differ by type.
  - [ ] The last backup type is shown.
- **Test plan:** unit (option default), UI (cards and confirmation), manual script (export both types).
- **Sources:** our design.
- **Baseline:** `[~]` encryption exists in `packages/core/src/sync-crypto.ts` and backup export exists in `packages/db/src/backup.ts`; nothing connects them by default.
- **Arabic and RTL:** The typed confirmation accepts the Arabic word `غير_مشفّر` when the interface is Arabic, and the file extension stays LTR.

### ENC-055 At-rest encryption for the local database

- **Parent / sub-features:** children ENC-055.1 (option), ENC-055.2 (honest limits), ENC-055.3 (key source)
- **What it does:** The local database can be encrypted at rest with a passphrase derived key. The option is documented with what it does and does not protect, and no paid edition is required.
- **Rules and edge cases:**
  - 1. The at-rest option uses a page-level encryption library only if its free edition is the one used; a paid tier is a comparison note, never a dependency.
  - 2. The passphrase derives the database key with the same KDF rules as ENC-018, and the parameters are stored beside the database.
  - 3. The passphrase is asked at app start when at-rest encryption is on, and the app cannot open the database without it.
  - 4. The option states that it protects a copied database file and does not protect a running app on an unlocked device.
  - 5. Turning it on re-encrypts the whole database once, with a progress state and a resumable job (ENC-062).
  - 6. Turning it off rewrites the database unencrypted and requires the passphrase and a confirmation that names the exposure.
- **Data:** database file level; `device_settings.at_rest text not null default 'off' check (at_rest in ('off','on'))`, migration `083`.
- **API and events:** local.
- **UI:** Settings, Storage: a switch with the two limit sentences and the passphrase fields.
- **Repo placement:** db `packages/db/src/database.ts` (unknown exact file name at this commit; the raw handle comes from `getRawDb` in `packages/db/src/backup.ts`), core `packages/core/src/vault/keys.ts`, page `apps/web/app/settings/storage/page.tsx` (new).
- **Dependencies:** ENC-018, ENC-062, ENC-054.
- **Acceptance:**
  - [ ] No paid edition is required.
  - [ ] KDF parameters are stored beside the database.
  - [ ] The app refuses to open without the passphrase when on.
  - [ ] Both limit sentences are present.
- **Test plan:** unit (key derivation), manual script (copy the database file, try to open it), UI (switch and limits).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 8 records page-level encryption mechanics and that a paid tier exists, which is why rule 1 excludes it. The research file is provisional and its numbers are not adopted.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/settings/storage/page.tsx`, `apps/web/src/components/VaultAtRestPanel.tsx`, `apps/web/src/lib/vault-at-rest.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no at-rest encryption; `getRawDb` is used in `packages/db/src/backup.ts`.
- **Arabic and RTL:** The two limit sentences are authored in Arabic; the switch label is translated and the passphrase fields are LTR.

### ENC-056 Backup manifest and integrity

- **Parent / sub-features:** children ENC-056.1 (manifest), ENC-056.2 (checksum), ENC-056.3 (mismatch)
- **What it does:** A backup carries a manifest with the schema version, the table counts and a checksum of the document, so a truncated or edited file is detected before a restore.
- **Rules and edge cases:**
  - 1. The manifest is inside the document under `manifest` and carries `schemaVersion`, `createdAt`, `tableCounts` and `checksum`.
  - 2. The checksum is the hex SHA-256 of the canonical JSON of everything except the `manifest.checksum` field.
  - 3. A mismatch refuses the restore with `checksum_mismatch` and names the two values.
  - 4. A document with no manifest is refused as `not_a_backup`, unless it is a legacy export, which has its own reader.
  - 5. The checksum is an integrity check, not a signature; the UI does not call it proof of origin.
  - 6. An encrypted backup checks the manifest after decryption, so a wrong passphrase is reported first (ENC-005).
- **Data:** `manifest` object inside the backup document.
- **API and events:** computed in `backupAll`, checked in `restoreAll`.
- **UI:** Restore dialog shows `File integrity checked` after a successful check and the mismatch detail on failure.
- **Repo placement:** db `packages/db/src/backup.ts`, tests `packages/db/tests/backup-manifest.test.ts` (new).
- **Dependencies:** ENC-010, ENC-013, ENC-050.
- **Acceptance:**
  - [ ] The manifest carries the four fields.
  - [ ] The checksum excludes itself.
  - [ ] A mismatch refuses with both values.
  - [ ] The UI never calls the checksum a signature.
- **Test plan:** unit (checksum, tamper), handler (truncated file), UI (integrity line), manual script (edit a row and restore).
- **Sources:** our design; `sha256Hex` and `canonicalJson` in `packages/core/src/crypto-sync.ts` provide the pieces.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/db/src/backup-manifest.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no manifest or checksum in `packages/db/src/backup.ts`.
- **Arabic and RTL:** The integrity line is translated and the two checksum values in a mismatch render as LTR monospace spans.

### ENC-057 On-device backup rotation

- **Parent / sub-features:** children ENC-057.1 (schedule), ENC-057.2 (count), ENC-057.3 (space)
- **What it does:** The app keeps the last three automatic backups in its own folder, deletes older ones, and never grows without a cap.
- **Rules and edge cases:**
  - 1. An automatic backup runs once per day when the app starts and the last one is older than 24 hours.
  - 2. Three files are kept; the fourth oldest is deleted after the new one is written and verified.
  - 3. A backup that fails verification is deleted immediately and the previous file stays.
  - 4. The total size of the folder is capped at 500 MiB (`proposal`); when the cap is reached the oldest file is deleted first and the UI says a backup was dropped.
  - 5. Automatic backups are encrypted with the same passphrase flow only if a passphrase was set; otherwise they are plain and the settings page warns once.
  - 6. A person can delete all automatic backups from settings with one action.
- **Data:** files in the app data folder; no table.
- **API and events:** local; a worker job `apps/worker/src/backup-rotation.ts` (new).
- **UI:** Settings, Storage: `Automatic backups` with the count, the folder size and a delete action.
- **Repo placement:** db `packages/db/src/backup.ts`, worker `apps/worker/src/backup-rotation.ts` (new), page `apps/web/app/settings/storage/page.tsx`.
- **Dependencies:** ENC-050, ENC-054, ENC-056.
- **Acceptance:**
  - [ ] Daily cadence with a 24 hour guard.
  - [ ] Three files kept.
  - [ ] A failed backup is deleted.
  - [ ] The size cap is enforced.
- **Test plan:** unit (rotation with a fake clock and fake filesystem), worker test (cap), UI (counts), manual script (run four days of starts in a fixture).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/db/src/backup-rotation.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no automatic backup.
- **Arabic and RTL:** The folder size uses locale digits and a translated unit; the delete action label sits at the leading edge in RTL.

### ENC-058 What a backup never contains

- **Parent / sub-features:** children ENC-058.1 (keys), ENC-058.2 (endpoints), ENC-058.3 (AI secrets)
- **What it does:** A backup never contains a private key, a push endpoint, an AI key, a passphrase, a PIN, or a vault data key in unwrapped form.
- **Rules and edge cases:**
  - 1. `online_identity` is exported empty (ENC-051).
  - 2. `push_subscriptions` is exported empty (ENC-051).
  - 3. AI endpoint columns are device local through `AI_ENDPOINT_COLUMNS` and `holdsAiSecret`, so a restored snapshot cannot carry them (PRM-051).
  - 4. The PIN record travels, because it is a hash and a salt, but the vault data key travels only in wrapped form.
  - 5. A test walks the exported document and asserts none of the forbidden column names carries a non-empty value.
  - 6. A vault item blob is exported as ciphertext, and the wrapped key is included, so a backup of a vault is still protected by the PIN.
- **Data:** no new table.
- **API and events:** `backupAll` projection rules.
- **UI:** The backup summary lists `not included` items in plain words.
- **Repo placement:** db `packages/db/src/backup.ts`, tests `packages/db/tests/backup-secrets.test.ts` (shared with PRM-051).
- **Dependencies:** ENC-051, ENC-032, PRM-051.
- **Acceptance:**
  - [ ] The forbidden columns are empty in an export.
  - [ ] The PIN record travels only as a hash.
  - [ ] The vault key travels only wrapped.
  - [ ] The walk test passes.
- **Test plan:** unit (export walk), manual script (export with a PIN and a vault, inspect the JSON), UI (summary).
- **Sources:** our design; `AI_ENDPOINT_COLUMNS`, `holdsAiSecret` and `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts`.
- **Baseline:** `[x]` the AI and device-local rules exist; `[~]` no walk test.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/db/tests/backup-secrets.test.ts` does not resolve. holdsAiSecret and AI_ENDPOINT_COLUMNS exist (`packages/db/src/backup.ts`), so the behaviour is built and the test named here is not in the tree.
- **Arabic and RTL:** The summary items are translated phrases, and the raw column names appear only in an LTR code span for support.
