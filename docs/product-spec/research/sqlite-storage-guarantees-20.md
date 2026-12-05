> Bro approved-research delivery (7 approved URLs only, all consumed). Raw credit only, no unique-feature credit. RFC parts are own-word summaries, reuse conditions unresolved. Not independently tested. Request logs kept. Data only.

# Chunk 20: SQLite storage guarantees for a local-first sync client (v3)

Research chunk for question Q3. The seven exact content URLs listed in `17-prefetch-ledger-v2.md` were approved for retrieval at 01:59:52 EET on 2026-11-29, and that approval was reconfirmed at 02:00:02 EET; ledger v4 (`19-prefetch-ledger-v4.md`) narrowed the HTTP question only, so it does not bear on this one. The four pages below are the SQLite subset of that approved list. Retrieval stayed inside those exact URLs: no search, no follow-on links, no other pages on the domain. This file grants no access; it records only what was read. Retrieved 2026-11-29, summarized in my own words with no verbatim reuse. Nothing implemented or tested.

Bullet tags: [S] sourced from the page named, [P] proposed by me, [U] unverified. Parent IDs here are a citation scheme, the stable IDs each bullet carries so a later file can reference it: `S-20-ACID`, `S-20-HW`, `S-20-COMMIT`, `S-20-ROLLBACK`, `S-20-MULTI`, `S-20-DETAIL`, `S-20-OPT`, `S-20-LOCK`, `S-20-WAL`, `S-20-P1`.

## 0. What this version corrects

- v3 changes wording only: the opening statement is now a neutral access statement, and internal routing wording is removed. No sourced claim, gap or count changed.
- The v1 request log said "no other requests" without saying that the retrieval round also contained a browser session. The session existed, but it opened only rfc-editor.org and w3.org pages, never sqlite.org. The log now names it and states its scope, and section 1 reconciles it line by line.
- v1 said the atomic-commit page was held only as "table of contents and hardware assumptions". That is wrong: the held text runs through section 7.5, including the full per-step commit detail and the rollback, multi-file and optimisation sections. Sections 6 to 10 below are built on that text, which v1 under-used.
- v1's gap note put the WAL-reset bug "beyond the truncation point". It is not: the WAL page was held complete to its footer, and section 11 of the page is summarized below.
- Nothing was refetched for v2 or v3. Every correction comes from the fetch text already held, and no new domain, page or link was requested.

## 1. Request log (EET), reconciled

| Time     | URL                                       | Result                                                   |
| -------- | ----------------------------------------- | -------------------------------------------------------- |
| 02:00:09 | https://www.sqlite.org/transactional.html | Retrieved, 1,005 bytes, complete short page              |
| 02:00:09 | https://www.sqlite.org/wal.html           | Retrieved, 31,658 bytes, complete to the page footer     |
| 02:00:09 | https://www.sqlite.org/lockingv3.html     | Retrieved, 23,910 bytes, complete to the page footer     |
| 02:00:09 | https://www.sqlite.org/atomiccommit.html  | Retrieved, 50,086 bytes, cut mid-sentence in section 7.5 |

Reconciliation of the browser session, which v1 omitted: one browser session was opened during this retrieval round and used at 02:00:24 on rfc9110, 02:00:32 on rfc9111 and 02:00:40 to 02:00:47 on the WebAuthn page, and it was closed at 02:00:55. It never loaded a sqlite.org page. So the correct statement is: four plain requests on sqlite.org, plus a browser session that touched three non-SQLite pages. v1's "no other requests" was accurate for sqlite.org but left the session invisible, and v1's covering summary described truncated pages being re-read in a browser session without saying which pages, which read as if it covered SQLite too. That sentence was ambiguous and this section replaces it.

No follow-on links were followed, no redirects, no search.

## 2. Licence, as observed

- Page checked: https://www.sqlite.org/copyright.html, retrieved 01:58:02 EET.
- What it says: "All of the code and documentation in SQLite has been dedicated to the public domain by the authors." and "Anyone is free to copy, modify, publish, use, compile, sell, or distribute the original SQLite code ... for any purpose, commercial or non-commercial, and by any means."
- Scope: that is the reading of the copyright page for SQLite's own code and documentation, and nothing wider. It is not a statement about any third-party material.

## 3. Coverage against the type matrix

| Type                      | Coverage in this chunk                                                         |
| ------------------------- | ------------------------------------------------------------------------------ |
| 3 offline                 | Partial. Durability and crash recovery only; no cache or offline UI behaviour. |
| 4 security/privacy        | Partial. Corruption and rollback guarantees; no threat model, no encryption.   |
| 13 product bilingual/i18n | Not addressed.                                                                 |
| All other types           | Not addressed by this chunk.                                                   |

## 4. Transaction guarantees

- `[S-20-ACID] [S]` A transactional database is defined as one where changes and queries appear Atomic, Consistent, Isolated and Durable, and SQLite is described as implementing serializable transactions with those properties even when interrupted by a program crash, an OS crash, or a power failure.
- `[S-20-ACID] [S]` All changes inside one transaction either happen completely or not at all, including when writing to disk is interrupted by any of those three failure types.
- `[S-20-ACID] [S]` The page says the claim is exercised by the project's regression suite using a harness that simulates OS crashes and power failures against the database file.
- `[S-20-ACID] [U]` That harness is the project's own claim about its tests; I did not run it and cannot verify it.

## 5. Hardware assumptions the durability depends on

- `[S-20-HW] [S]` Storage is written in sectors, the minimum writable unit; changing less than a sector requires read-modify-write of the whole sector.
- `[S-20-HW] [S]` Sector writes are not assumed atomic, but they are assumed linear: a torn write affects a prefix or a suffix, never the middle only.
- `[S-20-HW] [S]` The OS is assumed to buffer and to reorder writes, so flushes are issued at key points, and a flush is assumed to complete only when pending writes for that file are done.
- `[S-20-HW] [S]` The page states that flush and fsync primitives are known to be broken on some OS versions, which leaves open the possibility of corruption after power loss mid-commit, and that SQLite cannot detect or remedy that.
- `[S-20-HW] [S]` File growth is assumed pessimistic: the size may be updated before the content is written, so extra work guards against corruption in that window.
- `[S-20-HW] [S]` File deletion is assumed atomic from the process's point of view; a partially deleted file would likely corrupt the database.
- `[S-20-HW] [S]` Bit-error detection and correction are treated as the hardware's and OS's responsibility; SQLite adds no redundancy to detect corruption.
- `[S-20-HW] [S]` Powersafe overwrite, meaning a write does not damage bytes outside its range even across a crash, is assumed by default from version 3.7.9 onward, and can be disabled at compile or run time.

## 6. The commit sequence, with the reasoning inside each step

- `[S-20-COMMIT] [S]` The twelve steps in order: initial state, acquire a read lock, read needed information from the database, obtain a reserved lock, create the rollback journal, change pages in user space, flush the journal to storage, obtain an exclusive lock, write changes to the database file, flush those changes, delete the rollback journal, release the lock.
- `[S-20-COMMIT] [S]` The reserved lock exists so a writer can declare intent while other processes keep reading; only one process may hold it, and no other process should start writing while it is held.
- `[S-20-COMMIT] [S]` The journal is written before any database page changes, and its header records the original database size and the page number of each page stored, so growth during the transaction can be undone.
- `[S-20-COMMIT] [S]` A newly created journal file initially exists only in the OS disk cache, not on mass storage, which is why the later flush is a real step rather than a formality.
- `[S-20-COMMIT] [S]` Changes are made in the connection's private user space first, so other connections keep reading the unchanged content until the database file itself is written.
- `[S-20-COMMIT] [S]` The journal flush normally takes two flushes: the base journal content, then the header after it is modified to record the page count. The page explains the second flush in its garbage-handling section.
- `[S-20-COMMIT] [S]` The exclusive lock is taken in two moves, pending then exclusive. Pending lets existing readers finish but blocks new readers, specifically to stop a steady stream of short readers from starving the writer forever.
- `[S-20-COMMIT] [S]` Writing changes to the database file usually stops at the OS disk cache; a separate flush is what makes them survive a power loss.
- `[S-20-COMMIT] [S]` The commit instant is the deletion of the rollback journal. Before it, recovery makes the transaction appear never to have happened; after it, the transaction appears complete. The existence of the journal is the decision.
- `[S-20-COMMIT] [S]` Deletion is not atomic in itself but appears atomic to a process that can ask whether the file exists. As an optimisation the journal may instead be truncated to zero bytes or have its header zeroed; zeroing is not atomic, but a malformed header cannot roll back, so the commit happens as soon as the header is invalid, typically the first byte zeroed.
- `[S-20-COMMIT] [S]` Releasing the lock clears user-space state in older versions; newer versions keep the cache and, on the next shared lock, check a change counter in the first database page to decide whether to keep or discard it.

## 7. Rollback and hot journals

- `[S-20-ROLLBACK] [S]` Recovery begins when a process takes a shared lock and finds a journal file present, then tests whether it is hot.
- `[S-20-ROLLBACK] [S]` A journal is hot when all of these hold: it exists, it is not empty, there is no reserved lock on the main database, its header is well formed and not zeroed, and it names no super-journal or names one that exists.
- `[S-20-ROLLBACK] [S]` An exclusive lock is taken before replay so two processes cannot roll back the same hot journal at once.
- `[S-20-ROLLBACK] [S]` Replay writes the original page content back from the journal and truncates the database to the original size recorded in the journal header.
- `[S-20-ROLLBACK] [S]` The hot journal is deleted only after replay is flushed, using the same truncate-or-zero shortcut as the commit path, and the lock is then reduced to shared.
- `[S-20-ROLLBACK] [S]` Recovery is automatic and transparent: the application sees the aborted transaction as never having started.

## 8. Multi-file commit

- `[S-20-MULTI] [S]` With attached databases, each database has its own rollback journal and is locked separately, so a three-file transaction holds three reserved locks and three journals.
- `[S-20-MULTI] [S]` A super-journal lists the names of the participating journals rather than page data, and its existence is part of the hot-journal test.
- `[S-20-MULTI] [S]` Once the journals are deleted the transaction has committed, so deletion order does not matter as long as each journal is deleted before its database file is unlocked.

## 9. Details that change the durability model

- `[S-20-DETAIL] [S]` Complete sectors are always journaled: if any page inside a sector changes, every page in that sector is stored, because the hardware rewrites the whole sector and an interrupted write can damage the neighbours. Sector sizes above 512 bytes are supported from 3.3.14.
- `[S-20-DETAIL] [S]` Against garbage left by an interrupted append there are two defences: the page count in the header starts at zero, so a garbage journal rolls back nothing, and the header is kept in its own sector and flushed after the content.
- `[S-20-DETAIL] [S]` Under the default `synchronous=FULL` the journal is flushed twice. Under `synchronous=NORMAL` it is flushed once, which carries a corruption risk because the page count can reach the disk before the data, so a 32-bit checksum per journal page is evaluated during rollback and rollback is abandoned on a mismatch.
- `[S-20-DETAIL] [S]` The page states the checksum does not guarantee correctness, only makes a bad outcome unlikely, and that the checksums are written regardless of the synchronous setting.
- `[S-20-DETAIL] [S]` A cache spill happens when a large change overflows user-space memory before commit: the journal is flushed, an exclusive lock is taken and pages are written to the database, then the connection returns to modifying pages in memory, keeping the exclusive lock and appending a fresh journal header in its own sector.
- `[S-20-DETAIL] [S]` A spill escalates the lock from reserved to exclusive, reduces concurrency and adds slow flushes, so the page treats it as something to avoid rather than a normal path.

## 10. Optimisations that trade guarantees for I/O

- `[S-20-OPT] [S]` Since 3.3.14 the user-space cache survives a transaction boundary; on the next shared lock a counter in database header bytes 24 to 27 is compared against the saved value, and the cache is discarded only if it changed.
- `[S-20-OPT] [S]` Exclusive access mode keeps the exclusive lock across transactions, which avoids repeated change-counter writes and checks and lets commits zero the journal header instead of deleting the file. The header-zeroing part can also be set independently through the journal mode setting.
- `[S-20-OPT] [S]` Leaf pages of the freelist are not journaled, because their content carries no meaning; this cuts I/O on databases with free space.
- `[S-20-OPT] [S]` If the VFS reports atomic sector writes, and the page size equals the sector size, and a change touches exactly one page, SQLite skips journaling and syncing and writes the page directly. The shipped Unix and Windows VFS layers assume sector writes are not atomic.
- `[S-20-OPT] [S]` If the VFS reports safe append, the size-before-content assumption is relaxed for journal appends, removing the garbage window. This section is where the held text ends.

## 11. Lock states

| State                   | Meaning as documented                                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| `[S-20-LOCK]` UNLOCKED  | No locks held; the database may be neither read nor written; cached data is treated as suspect and re-verified |
| `[S-20-LOCK]` SHARED    | Read-only access; any number of processes may hold it; no writer may proceed while any SHARED lock is active   |
| `[S-20-LOCK]` RESERVED  | Signals intent to write later while still reading; only one at a time; new SHARED locks may still be acquired  |
| `[S-20-LOCK]` PENDING   | Wants to write as soon as current SHARED locks clear; no new SHARED locks are granted; existing ones continue  |
| `[S-20-LOCK]` EXCLUSIVE | Required to write; one only; coexists with no other lock; SQLite works to hold it as briefly as possible       |

- `[S-20-LOCK] [S]` The OS interface layer tracks all five states; the pager tracks four, because PENDING is only a stepping stone to EXCLUSIVE.
- `[S-20-LOCK] [S]` With multiple attached databases each has its own rollback journal plus a super-journal that lists their names rather than page data.
- `[S-20-LOCK] [S]` If autocommit tries to commit and fails because another process holds a SHARED lock, autocommit is turned back off so the commit can be retried later.

## 12. Write-ahead logging

- `[S-20-WAL] [S]` WAL became available in 3.7.0; the default atomic-commit mechanism is still the rollback journal.
- `[S-20-WAL] [S]` In WAL, original content stays in the database file and changes are appended to a WAL file; a commit is recorded by appending a commit record, so readers can keep working on the unaltered database while a commit lands in the WAL.
- `[S-20-WAL] [S]` Checkpointing moves WAL content back into the database, making three primitive operations: read, write, checkpoint.
- `[S-20-WAL] [S]` Automatic checkpointing by default happens when the WAL reaches 1000 pages, and the threshold is configurable or can be turned off for idle-time or separate-thread checkpointing.
- `[S-20-WAL] [S]` Stated advantages: faster in most scenarios; readers do not block writers and writers do not block readers; more sequential I/O; far fewer fsyncs, which matters where fsync is unreliable.
- `[S-20-WAL] [S]` Stated disadvantages: all processes must be on the same host, because WAL needs shared memory and does not work over a network filesystem; multi-database transactions are atomic per database but not across the set; page size cannot be changed in WAL mode; a read-only WAL database needs write access to the `-shm` file or to the containing directory, with a 3.22.0 relaxation when the `-shm` and `-wal` files already exist or the database is immutable; roughly 1 to 2 percent slower for read-mostly workloads; extra `-wal` and `-shm` files exist per database; checkpointing is an extra thing to manage; very large transactions are handled less well, with the recommendation to use a rollback mode above a few dozen megabytes, though 3.11.0 improved large-transaction behaviour.
- `[S-20-WAL] [S]` Queries can still return SQLITE_BUSY in three named cases: another connection holds exclusive locking mode; the last connection is closing and briefly holds an exclusive lock while cleaning up WAL and shared-memory files; or the first connection after a crash is running recovery under an exclusive lock.
- `[S-20-WAL] [S]` Checkpoint starvation is documented: a checkpoint cannot complete, and so cannot reset the WAL, while any other connection holds a read transaction, so the WAL keeps growing until a checkpoint finishes.
- `[S-20-WAL] [S]` With `synchronous=NORMAL` the checkpoint is the only operation that issues an fsync, so an application that checkpoints in a separate thread or process never blocks its main thread on a sync; the page then states the downside plainly, that transactions are no longer durable and may roll back after a power failure or hard reset.
- `[S-20-WAL] [S]` The WAL-reset bug: a data race, present from 3.7.0 (2010-07-21) through 3.51.2 (2026-01-09), fixed in 3.51.3 (2026-03-13), with backports for 3.44.6 and 3.50.7. It needs WAL mode, two or more connections on the same file in separate threads or processes, and a write or checkpoint at the same instant as a second checkpoint starting; a stale WAL-index field then makes a later checkpoint skip part of a committed transaction, and the database is corrupted.
- `[S-20-WAL] [S]` The page calls the occurrence rate low, says the developers could not reproduce it without special test hooks, and reports a 2026-08-24 update that a reproducer without the hooks now exists. Its guidance is to upgrade, while saying this is not an emergency because telemetry puts the rate at or below the expected rate of SSD failures and cosmic-ray hits.

## 13. Proposed place in our app, design only

- `[S-20-P1] [P]` Treat SQLITE_BUSY as a retryable, expected state, not a corruption signal, and distinguish the three named causes in logs so support can tell them apart.
- `[S-20-P1] [P]` Choose WAL for a local-first store, and accept its constraints explicitly: one host only, no network filesystem, and a checkpoint policy that the app owns rather than leaving at the 1000-page default.
- `[S-20-P1] [P]` Set a minimum SQLite version of 3.51.3, or one of the backported releases, so the WAL-reset race is not shipped, and record the check in the build.
- `[S-20-P1] [P]` Do not run `synchronous=NORMAL` on a store whose durability we promise, because the source ties that setting directly to transactions that can roll back after a power loss.
- `[S-20-P1] [P]` Keep transactions small: the source recommends rollback mode above a few dozen megabytes, which for a study app means chunking bulk imports rather than one huge transaction.
- `[S-20-P1] [P]` Never assume the platform's fsync is honest. Since the source says corruption is possible where it is broken, a sync client needs a separate integrity check after abnormal shutdown rather than trusting the commit.

Acceptance criteria, all unexecuted:

1. `[S-20-P1] [P]` Kill the process mid-commit and confirm the database opens with the transaction either fully present or fully absent. Unexecuted.
2. `[S-20-P1] [P]` A second connection writing during a long read returns SQLITE_BUSY and the app retries without data loss. Unexecuted.
3. `[S-20-P1] [P]` A bulk import of 100 MB is chunked and never runs as a single transaction. Unexecuted.
4. `[S-20-P1] [P]` A forced crash during checkpoint leaves a database that passes integrity checking on next open. Unexecuted.
5. `[S-20-P1] [P]` The build fails if the bundled SQLite is older than the fixed release. Unexecuted.

## 14. Gaps

- `[U]` The atomic-commit page was cut mid-sentence in section 7.5. Everything after that point is unread, including the rest of 7.5 and section 7.6, which the text refers to for the journal mode setting, plus anything the page carries after it.
- `[U]` The WAL page was held complete, but its sections on the WAL file format, read-only databases, avoiding excessively large WAL files, the shared-memory WAL-index implementation, WAL use without shared memory and backwards compatibility are held and not summarized here. I make no claim about them beyond the bullets above, and a later chunk can cover them from the same held text without a new request.
- `[U]` No measurement was done; every durability statement is the project's documented claim, not my test result.
- `[U]` Reuse conditions for the SQLite pages rest on the public-domain statement quoted above; I make no wider claim.

## 15. Counts

- Pages read: 4 (three complete, one cut in section 7.5).
- Line count: the file's own `wc -l` count is reported alongside it.
