# Safety copies before a Full Replace restore

A Full Replace restore deletes every non-device-local table, then inserts the file's rows. Before
this change a wrong or old file meant the current data was gone.

Now `POST /api/backup` in replace mode first writes a copy of the current data to
`restore-safety/` beside the database (mode 0600, written to a temporary name then renamed).
If the copy cannot be written or the folder is over 512 MB, the restore is refused with a 409 and
nothing changes. The response carries `safetyCopy`, the copy's id. Merge mode and inspection take
no copy.

The newest 3 copies are kept. Files in that folder that do not match the copy name pattern are
never listed or deleted.

- `GET /api/backup/safety` lists copies, newest first (`backup.read`).
- `POST /api/backup/safety` with `{ id, confirm: "UNDO" }` puts a copy back with a Full Replace
  (`backup.restore`). It writes a new copy of the current data first, so an undo can be undone.
  `id` must match the copy name pattern; no path is accepted.
- Screen: `/backup/safety`.

Device-local secrets (AI keys, sync credentials, the identity key) are not in a copy, because the
copy is `backupAll()`. They stay on the device through a restore, as before.

Not linked from `/backup` yet: `app/backup/page.tsx` is changed by an open PR (#1368). Rules live in
`packages/core/src/backup-safety`.

## Sessions, owner, keys and secrets survive a restore (same fix as #1496)

`user_sessions` is device-local by design, but the backup table list did not mark it, so a Full
Replace deleted this device's session rows and inserted the file's. Restoring a file with no
session for this device signed the learner out, and session rows (with token hashes) from another
install would have been accepted here. `handlers/backup/keep-sessions.ts` now keeps this device's
session rows exactly as they were and drops any that arrive in the file, for both a restore and an
undo. `packages/db/src/backup.ts` is not changed (open #1354); the long-term fix is to add
`user_sessions` to `DEVICE_LOCAL_TABLES` there. Between the restore commit and the session
re-insert there is a short window with no sessions; a crash inside it signs the learner out, which
is the old behaviour.

`keep-auth.ts` keeps six device-local tables (user_sessions, owner_identity, owner_pairings, owner_pairing_failures, api_keys, install_secrets); see #1496 for the full reasoning.

`GET /api/backup` also blanks those six tables now (`export-filter.ts`); see #1496 for why, and for
the warning about backup files made before this change.

The cloud sync push (`packages/db/src/cloud-sync.ts`) also stops uploading those six tables; details
and the warning about syncs already performed are in #1496. A conflict in that file is expected;
keep the six added names.
