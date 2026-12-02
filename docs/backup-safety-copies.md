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
