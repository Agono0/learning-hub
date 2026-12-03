# Verifying your work on this box

Every item here has already produced a false result for someone working on this repo: a test that
looked green because it never loaded, a typecheck read as red because the machine killed it, a
timing quoted as a budget. Each one is written as what to run and what the wrong version looks like,
because a verification step that silently does not run is worse than no verification at all.

Every command here assumes a clone with dependencies installed. On an uninstalled tree nothing on
this page produces a verdict: `npm run typecheck` exits 1 with thousands of TS2307 "Cannot find
module" errors, which measures the tree, not your branch. Check that first:

```bash
ls node_modules/.bin/tsc && node_modules/.bin/tsc -v
```

## 1. The test command that actually runs an `apps/web` file

The `@/` alias for the web app is declared in `apps/web/vitest.config.ts`. A root-level
`npx vitest run <file>` does not load that config, so `@/server/...` never resolves: the run prints
`Cannot find package '@/...'` and the file is never loaded. A file that never loaded cannot fail, so
it can only ever look green.

Run it through the workspace instead:

```bash
npm run test --workspace @learning-hub/web -- tests/inbox-empty-view.test.ts
```

`apps/web/package.json`'s `test` script is `vitest run`, and running it as a workspace script is
what puts `apps/web` in the working directory, where its config is found. Two siblings for the other
suites: `test:dom` (`vitest run --config vitest.dom.config.ts`) and `test:ui` (`playwright test`).

## 2. Typechecking: the whole-repo run first, then a partition

**The whole-repo run is the standard, and it has a standard invocation.** `npm run typecheck` runs
every workspace's own `tsc -p tsconfig.json --noEmit` and then `tests/e2e`. To be comparable with CI,
run it the way CI does:

```bash
NODE_OPTIONS=--max-old-space-size=6144 node_modules/.bin/tsc -v
timeout 600 env NODE_OPTIONS=--max-old-space-size=6144 npm run typecheck
```

Quote the compiler version with the result. A run without the heap setting is measuring a different
machine, and a run you cut off at 100 or 115 seconds reached no verdict at all - that is a third
outcome, not a pass. That is the evidence a body should quote: "typecheck, whole repo,
`NODE_OPTIONS=--max-old-space-size=6144`, tsc 7.0.2, exit 0". A package-scoped run cannot see a
cross-package type error, so a clean package run is not the same claim and must never be reported as
one.

If the whole-repo run dies at 6 GB, do not raise the heap again. Check whether your run covers the
same project set CI covers, or a larger one, and report that difference instead.

When the whole-repo run dies, the fallback is a partition, and the body says both things - which run
produced the clean result, and the numbers for the death of the bigger one: command, heap size, peak
RSS, exit code. For example "typecheck, `packages/db` only, exit 0; whole-repo run killed, exit 137,
peak 1692 MB".

The compiler here is the native binary: `typescript` is aliased to `npm:@typescript/typescript6`,
and `scripts/project-partition-tsc.sh` runs `node_modules/@typescript/typescript-linux-x64/lib/tsc`
(7.0.2) directly. A whole-package run does not fit in the box's 1993 MiB, so the repo's shape for a
scoped run is a partition: name the project and a pattern, and the script narrows what the compiler
has to read.

```bash
bash scripts/project-partition-tsc.sh apps/web 'hud=src/components/QuickHudModal\.tsx$'
```

The arguments are `<project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]`. Each
run prints `files=` (what the config listed), `program=` (what the compiler actually read once
imports were followed), `exit=` and `peakRSS=`.

Three outcomes, never two. A killed run exits 137 and prints no typecheck result: that is
**unmeasured**, not a pass and not a failure, and it is reported as did-not-fit with the box's RAM,
the run's peak RSS and the program count. A run stopped by your own timeout reached no verdict
either. Only an exit 0 with the invocation above is "clean".

If a run reaches an error in a file that is byte-identical to `origin/main`, name it as `main`'s
state rather than counting it against your branch, and say which files they were.

For `apps/web`, the pattern has to name a component rather than a directory. The script's own header
records the measurements: an 854-file directory partition still peaked at 1794 MB and died at 16 s,
because the closure is the project, while a component-sized closure of about 2500 files completes at
about 1600 MB. `packages/core` is tighter still - a 1489-file `src/` partition is killed at 1689 MB,
because `types: ["vitest/globals"]` pulls the vitest type graph into every partition, so there a
partition has to be one component rather than a whole directory.

## 3. The heap flag matches CI; it does not raise the ceiling

Set `NODE_OPTIONS=--max-old-space-size=6144` so your run matches CI, but do not expect it to buy
headroom. `--heap` on the partition script sets the same variable, and the native compiler is an ELF
binary, not a node process, so it never reads it: the same program at heap 1536, 2048 and 3072 was
killed at the same point, peaking at 1799, 1807 and 1802 MB. What bounds these runs is the memory the box has. The
lever is a smaller program - a narrower pattern - not a larger ceiling. Report the peak, not the
flag.

## 4. Wall clock on this box is a shape, not a budget

One project, three shapes, three answers, all recorded in the header of
`scripts/project-partition-tsc.sh`: a files-only web closure completes at about 1517 MB peak; the
same closure under an `extends`+`files` config was killed twice and once limped to 61 s; the
854-file partition died at 16 s. Quote a timing with the conditions it was measured under - which
shape, which peak, what else was running - or quote it as a shape rather than a budget. A number
taken from a loaded box is not a regression.

## 5. Delete by exact path, never by wildcard

Generated files are deleted by name; tracked files are not deleted at all. `rm -f
apps/web/tsconfig.gate-*.json` deleted a tracked file that belonged to another lane, and only
`git status` caught it. Run `git status --short` immediately before every push, not after a cleanup,
and if a file you did not create shows up as deleted or modified, stop and say so rather than
resolving it yourself.

## 6. No workflow produces a check run for a pull request

`ci.yml` runs on pushes to `main` and on `workflow_dispatch`; `native-check.yml` on pushes to
`main`; `native.yml` on `v*` tags; `nightly.yml`, `promote.yml` and `readme-screenshots.yml` only on
manual dispatch. None of them has a `pull_request` trigger, so a pull request produces no check runs
at all - and an empty checks list is not "pending", it will stay empty. The gate is the run on your
branch, with the commands and their results in the PR body.

## 7. An alias error means the file never ran

If a test command errors about resolving `@/...`, that is the file not loading: not a failing test
and not a pass. Fix the invocation (item 1) and run it again. Do not record the error as either
outcome.

## 8. Merge `main` before you read your own diff

A branch that has not merged `main` since a file was deleted from `main` shows that file as being
added back in its own diff. A documentation branch ended up looking like it was resurrecting two
tsconfig fragments that `main` had removed. So before you read your diff or push:

```bash
git fetch origin main && git merge origin/main && git diff --stat origin/main..HEAD
```

Then check that every path in that list is a file you meant to touch. A file you did not edit
appearing as added or deleted is a stale branch, not a change of yours.

## Reporting what you ran

For each command: the exact command, the file or project it covered, the exit code, and the peak if
it was a typecheck. A killed run is did-not-fit with its numbers. A run that never loaded its file
is not a result at all. Name the sha you ran on, because the tree moves under you - every count in
[`working-on-this-repo.md`](working-on-this-repo.md) carries the command that prints it for the same
reason.
