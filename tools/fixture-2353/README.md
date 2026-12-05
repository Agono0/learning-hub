# Fixture: the reading cluster at its PRE-#2353 shape

`old-shape.db` is a real SQLite database produced by this tree's own `initDb` at

    Agono0/learning-hub  main @ 925a9e955879fc9e283aaba103c3bc0e43ac7974

(head re-derived by `git ls-remote` at 2026-12-05T06:13:45Z; unchanged from the base the audit lanes used).

It captures the shape **before** `workspace_id` is added to `sources` and its dependents. That is the point of committing it now: once migration 714 lands, a database in this shape cannot be produced again, because `schema.ts` will declare the column and every fresh database will have it.

- `sha256  7cf52cccabaf27c0cc152dce8f897c2fd08a93093491718df60d80e180d5c21a`
- `bytes   7303168`
- `pragma integrity_check` → `ok`; 1783 pages; 722 tables; 424 migrations applied, highest 713.

The root `.gitignore` ignores `*.db` (line 8), so a plain `git add tests/fixtures/2353`
silently omits this database and the branch looks fine while carrying nothing. The
`tests/fixtures/2353/.gitignore` in this branch negates it with `!old-shape.db`; check with
`git check-ignore -v tests/fixtures/2353/old-shape.db`, which should report the negation and
not the root rule.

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

## Size, and why it is not a few hundred KB

The file is 7,303,168 bytes and an **empty** database at the same head is also 7,303,168 bytes: the schema is 722 tables plus their indexes, and the fixture's rows fit inside pages that already exist. Trimming to a few hundred KB would mean shipping a partial schema, which defeats the purpose. If 7 MB is too heavy for the repo, commit `build-fixture.mts` and this README alone and keep the binary out; the recipe regenerates it at this head, but not after the migration.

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

sha256 7cf52cccabaf27c0cc152dce8f897c2fd08a93093491718df60d80e180d5c21a
7303168 bytes; integrity_check ok; 424 migrations applied, highest 713.
Rebuild: npx tsx tools/fixture-2353/build-fixture.mts <out.db>
```
