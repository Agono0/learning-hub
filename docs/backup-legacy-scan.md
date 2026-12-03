# Check older backups

A read-only screen at `/backup/legacy-scan` that tells a learner whether an older backup file, or
the cloud copy, may hold data that should have stayed on the device.

- **File check.** The learner picks a backup file. The browser sends it to
  `POST /api/backup/legacy-scan`. The server reads it in memory, counts rows in the tables that
  never belong in a backup, and answers counts only: `clean`, `flagged`, `encrypted` or
  `unreadable`. Names and content are never returned. An encrypted file is reported as encrypted,
  not as clean, because it cannot be read without its passphrase.
- **Cloud copy.** `GET /api/backup/legacy-scan` reports one of: not set up, never pushed,
  protected (end-to-end encryption on), or treat as exposed (pushed with encryption off). The
  state cannot tell when encryption was switched on, and the screen says so.
- **Nothing else.** The scan changes no rows, writes no files and does not touch key handling or
  rotation. Whether to change any secrets is the owner's decision.

Rules are in `packages/core/src/backup-legacy-scan`; the route is
`apps/web/src/server/handlers/backup/legacy-scan/route.ts`.
