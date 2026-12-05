# A restore must not change who can sign in

`POST /api/backup` (default Full Replace) deleted every non-device-local table and inserted the
file's rows. `user_sessions` is device-local by design but was not on the backup list, so the file
decided who was signed in:

- A session row in the file (token hash, actor id, no revocation) authenticated here after the
  restore. `requirePrincipal` looks a session up by `token_hash` alone.
- A session ended after the backup was taken came back to life when that backup was restored.
- A file with no session for this device signed the learner out of the device they restored from.

`handlers/backup/keep-sessions.ts` keeps this device's session rows exactly as they were across
the restore and drops any that came in. A restore never changes who is signed in.

Remaining window: between the restore commit and the re-insert, no sessions exist; a crash there
signs the learner out. The lasting fix is `user_sessions` in `DEVICE_LOCAL_TABLES`
(`packages/db/src/backup.ts`, changed by open #1354). Merge-mode restore is not covered here.

## Same class: owner, pairings, keys, secrets

`owner_identity`, `owner_pairings`, `owner_pairing_failures`, `api_keys` and `install_secrets` are in
`sync.ts` SKIP_TABLES (device-local) but also missing from the backup list, so a Full Replace took
them from the file: the file chose the owning actor, could carry a pairing code hash or an API key
row, and replaced signing secrets. `keep-auth.ts` keeps this device's rows in all six tables
(`RESTORE_KEEPS_TABLES`). Test: a file that changes the owner, plants a pairing and a key and
overwrites a secret leaves all four tables byte-identical.

Not fixed here (needs `packages/db/src/backup.ts`, open #1354): `backupAll()` also exports these
tables, so a backup file carries session token hashes, API key hashes, pairing hashes and
`install_secrets` values in plain JSON. Adding the six names to `DEVICE_LOCAL_TABLES` fixes export
and restore at the source and makes `keep-auth.ts` redundant.

## The download no longer carries credentials

`GET /api/backup` goes through `handlers/backup/export-filter.ts`, which blanks the same six tables
and restamps the checksum, so the file still verifies. `backup.ts` is untouched (open #1354). When
that PR lands, adding the six names to `DEVICE_LOCAL_TABLES` there makes both `keep-auth.ts` and the
export filter redundant, and they can go.

**Backups made before this change.** Every backup file created so far carries session token hashes,
API key hashes, pairing code hashes and `install_secrets` values (webhook signing secrets) in plain
JSON. Anyone holding one should treat it as a credential file. If a backup ever left the machine
(shared, emailed, synced to a drive), `install_secrets` should be rotated and API keys re-issued;
that is for the owner to decide. Cloud sync's outbound push (`packages/db/src/cloud-sync.ts`) also
builds on `backupAll()` and is not covered by this change.

## Cloud sync push

`packages/db/src/cloud-sync.ts` builds its outbound snapshot from `backupAll()` and already deletes
the page tables from it. The same loop now deletes the six credential tables, so a push never
uploads session token hashes, API key hashes, pairing hashes or `install_secrets` values to
Dropbox, GitHub, Google Drive or WebDAV. Test: `packages/db/tests/cloud-sync-no-credentials.test.ts`
(fails without the change). Pull and merge already skip these tables (`sync.ts` SKIP_TABLES).

**Syncs already performed** pushed those tables to the learner's provider. With E2EE off they sit
in plain JSON at the provider; with E2EE on they are encrypted under the sync passphrase. The file
at the provider is overwritten by the next push, but earlier revisions (GitHub history, Drive and
Dropbox versions) may keep them. Treat old revisions as credential files and rotate
`install_secrets` and API keys if the provider account is not fully trusted. Owner's decision.

A conflict in `cloud-sync.ts` with another PR is expected: resolve it by keeping the six added
names in that delete list.
