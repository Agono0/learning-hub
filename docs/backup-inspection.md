# Inspect a backup before restoring

Choose a whole-database JSON backup on Backup, Sync & Import/Export, then select
**Inspect backup**. Encrypted files use the existing decryption path; enter the
file's passphrase if needed. Inspection does not restore, merge or sync data.

The summary compares incoming row counts to counts in the local installation.
It lists omitted non-device-local tables, even empty ones. **Full Replace clears
local non-device-local tables, including those omitted from a partial file.**
To proceed, choose Full Replace, type `REPLACE`, then select the destructive
confirmation. Cancel or Keep local data does not restore anything.

Smart Merge still uses the existing merge implementation. Counts are not
predictions of inserted, updated or deleted rows. Inspection checks the supported
envelope version, scalar row shape and known table names. It does not simulate
row inserts, validate every column/foreign key or guarantee a successful restore.
Actual restore still performs its own validation and existing transaction handling.

Device-local tables are identified as preserved. Incoming rows for those tables
are ignored by restore. AI endpoint settings and credentials keep their existing
local-only behavior. The response shows no card text, notes, row samples or
credential values. Export time is untrusted file metadata, not proof of freshness.

The file and passphrase remain in page memory, not browser storage. Inspection
sends the selected payload to the existing app backend, which may be the local
worker in a desktop build. The metadata response uses `Cache-Control: no-store`,
including error responses. Changing the selected file or passphrase invalidates
the result; a late response cannot unlock a newer selection. Local counts may
change after inspection. A populated known table missing from the installation
blocks the page's actions until the installation is updated.

## API and compatibility

`POST /api/backup?action=inspect` accepts the same bounded plain/encrypted payload
as restore and returns `{ ok: true, inspection }`. `inspection` contains version,
export timestamp, total incoming count, per-table incoming/local counts and flags,
omitted local table names, and unavailable populated table names. Unknown names
and malformed row values produce generic structural errors without echoing them.
The existing 64 MiB streaming body limit applies. `action=inspect` takes precedence
over `mode=merge` or `mode=replace`, and performs no database writes.

Existing no-action restore and merge calls retain their contract. Inspection is a
UI safety step, not an API authorization token or a new restore mode. It does not
change cloud synchronization, export sanitization, secret policy or DB schemas.

## Verification

DB tests use disposable in-memory databases and compare rows before/after
inspection, including protected values. Handler tests cover plain/encrypted input,
wrong passphrases, incompatible envelopes and body limits alongside existing
restore/merge tests. State tests reject stale responses and require exact destructive
confirmation. Browser tests use labeled API fixtures on the actual backup page to
check cancellation, retry, file/passphrase invalidation and narrow light/dark layouts.
These fixtures verify UI behavior, not a live restore or database round trip.
