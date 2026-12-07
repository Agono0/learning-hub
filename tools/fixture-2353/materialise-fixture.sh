#!/bin/sh
# Materialise tests/fixtures/2353/old-shape.db from the committed dump.
#
# The dump is the fixture. It is 347 KB of SQL where the database is 7.3 MB of pages, and the pages are
# almost all schema: an empty database at the same head is the same 7.3 MB. Replaying this file produces
# the same 722 tables, the same rows and the same FTS triggers, which is what the #2353 backfill test
# needs.
#
# Use the sqlite3 CLI, not Python's sqlite3.iterdump(): iterdump emits both the FTS virtual tables and
# their shadow tables as CREATEs and the replay fails on `table 'fts_canvases_config' already exists`.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
fixture="$here/../../tests/fixtures/2353"
out="$fixture/old-shape.db"
rm -f "$out"
sqlite3 "$out" < "$fixture/old-shape.sql"
echo "materialised $out"
