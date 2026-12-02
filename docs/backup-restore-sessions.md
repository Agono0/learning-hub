# A restore must not create, revive or end sessions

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
