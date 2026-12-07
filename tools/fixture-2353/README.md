# Fixture: the reading cluster at its PRE-#2353 shape

`tests/fixtures/2353/old-shape.sql` is a dump of a real SQLite database produced by this tree's own `initDb` at

    Agono0/learning-hub  main @ 925a9e955879fc9e283aaba103c3bc0e43ac7974

(head re-derived by `git ls-remote` at 2026-12-05T06:13:45Z; unchanged from the base the audit lanes used).

It captures the shape **before** `workspace_id` is added to `sources` and its dependents. That is the point of committing it now: once migration 714 lands, a database in this shape cannot be produced again, because `schema.ts` will declare the column and every fresh database will have it.

The dump is what is committed: **347,516 bytes**. Materialising it gives a 7,303,168-byte database whose
sha256 is `3fc9724c4c4cd34c8b298b854115fe85776730ff7802a256cac710a8a2967ecb` - not the sha256 of the
database the dump was taken from (`7cf52cccabaf27c0cc152dce8f897c2fd08a93093491718df60d80e180d5c21a`),
because a replayed database need not lay its pages out the same way. The shape is what matters, and the
shape is identical: see "What the dump reproduces" below.

- `pragma integrity_check` → `ok` on the materialised file; 722 tables; 424 migrations applied, highest 713.

The database is **not** committed. The root `.gitignore` ignores `*.db` (line 8) and
`tests/fixtures/2353/.gitignore` keeps that rule local and says why: the file is 7.3 MB of pages for a
shape a 347 KB dump carries. `tests/fixtures/2353/old-shape.sql` is the fixture; materialise it with

```sh
tools/fixture-2353/materialise-fixture.sh
```

which runs `sqlite3 tests/fixtures/2353/old-shape.db < tests/fixtures/2353/old-shape.sql`.

## Reproducing it (only possible at the head above)

```sh
git checkout 925a9e955879fc9e283aaba103c3bc0e43ac7974
npm ci
npx tsx tools/fixture-2353/build-fixture.mts /tmp/old-shape.db
```

`build-fixture.mts` imports `initDb` from `@learning-hub/db`, so every table, index, trigger and FTS shadow table is created by the same code a fresh install runs. It then inserts rows and calls `deleteSource()` for the third source, so the trash snapshot is written by the app's own delete path rather than by hand.

## What it covers

All seventeen tables in the #2353 blast radius: `sources` plus the sixteen dependents.

| table | rows | what it proves |
| --- | --- | --- |
| `sources` | 2 | one live PDF, one live Arabic article; a third was deleted |
| `highlights` | 3 | two on the PDF, one on the Arabic source |
| `annotation_log` | 2 | device-local rows that survive the source |
| `highlight_trash` | 1 | a deleted highlight, device-local |
| `source_trash` | 1 | written by `deleteSource()`; its source row no longer exists |
| `sq3r_sessions` | 1 | one session per source |
| `reading_books` | 1 | book on the Arabic source |
| `reading_book_chapters` | 1 | chapter markdown with Arabic |
| `reading_book_pages` | 1 | fixed-layout page, base64 bytes |
| `reading_positions` | 1 | the older per-source offset table (`source_id`) |
| `reader_highlights` | 1 | PDF-anchored highlight |
| `reading_doc_positions` | 1 | per-document position (`document_id`) |
| `reading_bookmarks` | 1 | per-document bookmark |
| `pdf_pages` | 2 | two page text layers |
| `pdf_outline` | 1 | the file's own outline |
| `page_text_layers` | 1 | `page_id` is the string `1:1` (`${documentId}:${page}`) |
| `exposure_events` | 2 | one tied to a source, one with `source_id` NULL |

Arabic is carried with combining marks (`أَثَرُ التَّكرارِ المُتَباعِد`, shadda and fatha) so a migration that normalises text shows up as a byte change (MIG-001 rule 4).

`fts_sources` holds 2 rows for 2 live sources: the delete trigger removed the third, which is a live check that the FTS triggers are present in the fixture. A migration that rebuilds `sources` would drop those triggers and leave this count stale, so a test can assert it.

## What it does not cover

- Nothing in the reading cluster. All seventeen tables above have rows.
- Everything else in the schema is empty. The fixture is for the #2353 backfill, not a general seed.
- No `workspace_id` column exists anywhere in it (verified: `pragma table_info(sources)` has no such column).

## What the dump reproduces

Replaying `old-shape.sql` into an empty file gives the same shape, checked on the two things a backfill
test depends on:

- `sqlite_master` is identical: 1,763 rows, same `type`, `name`, `tbl_name` and `sql`, in the same order.
- Every table's row count matches: 721 tables, 586 rows in the source database and 586 in the materialised
  one, no table differing. `pragma integrity_check` is `ok`.

Use the `sqlite3` CLI, not Python's `sqlite3.iterdump()`. iterdump emits the FTS virtual tables and their
shadow tables both as CREATEs, and the replay fails with `table 'fts_canvases_config' already exists`.
The CLI's `.dump` handles the shadow tables correctly, which is why `materialise-fixture.sh` shells out to
it.

## Why a dump rather than the database

The database is 7,303,168 bytes and an **empty** database at the same head is also 7,303,168 bytes: the
schema is 722 tables plus their indexes, and the fixture's rows fit inside pages that already exist. The
dump says the same thing in 347,516 bytes of reviewable SQL, and it is the shape, not the page layout,
that the migration test reads.

## Suggested commit message

```
test(db): capture the pre-#2353 reading fixture

old-shape.db is a SQLite database produced by initDb at
925a9e955879fc9e283aaba103c3bc0e43ac7974, before workspace_id is added to
sources and its dependents. It cannot be regenerated once that migration
lands, which is why it is committed now.

Covers all 17 tables in the blast radius (sources + 16 dependents), with
Arabic text carrying combining marks, a deleted source whose trash row
outlives it, and an FTS row count that would go stale if the table were
rebuilt instead of altered.

Committed as old-shape.sql (347516 bytes); materialise with
tools/fixture-2353/materialise-fixture.sh. Replaying it reproduces the same
sqlite_master (1763 rows) and the same row counts (721 tables, 586 rows).
Integrity check ok; 424 migrations applied, highest 713.
Rebuild at the source head: npx tsx tools/fixture-2353/build-fixture.mts <out.db>
```
