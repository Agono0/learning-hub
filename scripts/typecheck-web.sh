#!/bin/bash
#
# apps/web's typecheck, as bounded partitions instead of one whole-project program.
#
# Why: `tsc -p apps/web/tsconfig.json --noEmit` asks for one program that needs more heap than the
# CI runner gives. It dies with `FATAL ERROR: Ineffective mark-compacts near heap limit` at ~6.1 GB
# on a 7 GB runner (exit 134), and because it dies inside the typecheck step, the lint, prettier and
# commitlint steps behind it in that job never run at all. A gate that is red no matter what anyone
# commits is worse than no gate.
#
# What this does not fix: the shared closure. Any web file pulls most of `packages/core` and
# `packages/db` in through the `paths` mapping, so one route file already reads ~2600 files (see
# docs/BUILD-MEMORY-CEILING.md). Partitioning does not shrink that; it bounds each program, so the
# step runs several smaller programs, each with its own heap ceiling, instead of one program that
# cannot finish.
#
# Buckets rather than regions: apps/web/tests holds ~1200 test files at its root, so there is no
# useful set of directory patterns, and `--buckets` makes the coverage total by construction.
#
# Exit codes are scripts/project-partition-tsc.sh's: 0 clean and fully covered, 1 a real type error,
# 3 a coverage shortfall, 4 a partition that did not fit the heap it was given (did-not-fit, which
# says nothing about the code).
#
# WEB_TSC_BUCKETS and WEB_TSC_HEAP (MB) override the partition count and the per-partition ceiling.
# The ceiling is read by the JavaScript compiler only; on the native compiler it is inert and the
# box's memory bounds the run.
set -u
cd "$(dirname "$0")/.." || exit 2
exec bash scripts/project-partition-tsc.sh apps/web \
  --buckets="${WEB_TSC_BUCKETS:-6}" \
  "--heap=${WEB_TSC_HEAP:-6144}"
