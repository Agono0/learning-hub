# verify-changed: the typecheck and tests for the files a branch changed

`npm run verify:changed` answers one question before you push: does the code I touched still
typecheck and pass its tests, on this box, without me building a scratch harness for it.

```bash
bun run verify:changed                      # against origin/main, including uncommitted work
bun run verify:changed -- --base main       # against another base
bun run verify:changed -- --files apps/web/src/lib/transport.ts   # skip git, name the files
bun run verify:changed -- --dry-run         # print the plan and the commands, run nothing
```

**The runner is `bun`.** `package.json` declares `"packageManager": "bun@1.4.5"` and the lockfile is
`bun.lock`. **`pnpm` is not used in this repo and never has been** - there is no `pnpm-lock.yaml` and
no `pnpm-workspace.yaml` - so a proving command that names `pnpm` cannot run, and a PR body that
names one reads as verification while proving nothing. Where an older document says `npm run
<script>`, read it as "run this script with the runner the repo declares"; the entry points that
exist are:

| what | command | defined by |
| --- | --- | --- |
| this check | `bun run verify:changed` | `package.json`, `verify:changed` |
| the whole-repo typecheck | `bun run typecheck` | `package.json`; runs each workspace's own script |
| `apps/web` typecheck | `bun run typecheck` in `apps/web` | `apps/web/package.json` -> `scripts/typecheck-web.sh` |
| `packages/db` typecheck | `bun run typecheck` in `packages/db` | `packages/db/package.json` -> `node ../../scripts/tsc-native.mjs -p tsconfig.json --noEmit` |

`bun test` exists as a runner, but whether bun can run on a given box is a separate question and this
document does not claim it can.

It prints one table and writes the same thing as JSON for the `/diagnostics/verify` panel.

```
file                                            package             partition                        exit   peak       verdict
----------------------------------------------  ------------------  -------------------------------  -----  ---------  ------------
packages/core/src/observability/spec-honesty.ts @learning-hub/core  core:src/observability               0   1493MB  pass
apps/web/src/components/diagnostics/x.tsx       @learning-hub/web   web:src/components/diagnostics     137   1692MB  did-not-fit
```

## What it does

1. **Reads the changed files.** The merge-base diff against `--base`, plus staged, unstaged and
   untracked work. A dotfile in any path segment is not a gate input: `packages/core/tests/
.translator-shape.ts` is on main and fails on purpose, and a changed-file gate that names files
   explicitly would compile it and report its intended failure as the branch's state.
2. **Maps each file to its workspace** by the nearest `package.json`, then groups files into
   partitions. A small directory is one partition; a directory holding more than `--max-group-files`
   source files is one partition per file. That split is a cost heuristic, not a claim: the
   partition script measured a 854-file directory partition of `apps/web` dying at 1794 MB while a
   component-sized closure fitted at about 1600 MB. The peak column is what tells the truth about
   any single run.
3. **Runs `scripts/project-partition-tsc.sh`** once per partition, as it is. This command does not
   build its own config, does not copy that script, and does not set a heap flag: on the native
   compiler the flag is inert, which is one of the things that script exists to stop people
   rediscovering.
4. **Finds the test files that cover the changed files** — a test that imports the module (through
   `./`, `@learning-hub/<pkg>/…` or `@/…`, resolved against each workspace's own `tsconfig.json`)
   or a test named after it — and runs them through the workspace's own `vitest`. Generic stems
   (`index`, `types`, `utils`) never match by name: a test called `index-shape.test.ts` says nothing
   about which `index.ts` it exercises.
5. **Prints one table** — file, package, partition, exit, peak RSS, verdict — and writes
   `.verify-changed/report.json`, which is gitignored.

## The verdicts, and why they are not two

| verdict       | meaning                                                                   | exit                   |
| ------------- | ------------------------------------------------------------------------- | ---------------------- |
| `pass`        | the run finished and exited 0                                             | 0, if every row passed |
| `fail`        | the run finished and reported an error                                    | 1                      |
| `did-not-fit` | the box killed it: 137 (kernel), 134 (V8 heap), 135 (SIGBUS)              | 2                      |
| `timed-out`   | it never finished inside `--timeout-minutes`                              | 2                      |
| `not-run`     | it could not start, or the partition script never got as far as compiling | 2                      |

`did-not-fit` is not a pass and it is not red. A box limit says nothing about the branch, and a
false green is the exact failure this command exists to prevent — so the command exits **2**, and
the report carries `summary.verified: false`. A script that only checks for exit 0 cannot read a
killed run as green.

**Do not read the partition script's exit code as the verdict.** A changed-file run is always a
partial run, and that script exits 1 on a partial run by design: its `union:` line reports the
project files no partition covered. This command reads the per-partition `exit=` lines instead, and
prints the union line as context.

## What it does not cover

- **Cross-partition semantics.** Partitions are separate programs, so a duplicate identifier or
  global declaration merging across two partitions is invisible here. That is a limit of
  partitioned typechecking, not of this wrapper.
- **The whole project.** A partial run covers the files it was given. The `union:` line says how
  many project files it did not cover, and that number is expected to be large.
- **Lint, format, the production build, the Playwright suites, the repo's own gates.** `npm run
lint`, `npm run format:check` and `npm run check` own those. This command answers the typecheck
  and the covering tests, and nothing else.
- **A green that means "shipped".** A pass here is a pass on this box with this memory. A run that
  did not fit is not evidence of anything, and the PR body should say which rows were which.

## When a row says did-not-fit

Read the peak, not the heap flag. Then either give the partition fewer files (`--max-group-files`
lowers the grouping threshold, and a single file is the smallest partition this command can make),
or run it on a box with more memory. Either way the PR says what was not verified and why, rather
than leaving a green that was never measured.

## Numbers worth quoting

The partition script's own header records the measurements this design follows, taken on a 1993 MiB
box: `packages/core/src/**` at 1489 files was killed at 1689 MB peak, `packages/core/**` at 2376
files was killed at 1688 MB, and one source file with its closure finished at 1672 MB. Two numbers
always travel together — `files` is what the partition listed, `program` is what the compiler read
once imports were followed. A one-component run printing `program=2911` is normal for this repo.

## The report

`.verify-changed/report.json` (`schema: verify-changed/1`) holds the rows, the union line, the
skipped files with the reason each was skipped, and `summary.verified`. The `/diagnostics/verify`
page renders it, and it is the file to attach to a PR when a row needs explaining.

## Before a direct push: the pre-land checks

`npm run check:land-ready` is the other half of that question. `verify:changed` asks whether the code
I touched still compiles and passes its tests. `check:land-ready` asks whether the tree I am about to
push is one the gates accept at all: the generators' own `--check`, a registry entry nothing binds, a
binding or key declared twice, and the two gate claims the pull-request template asks an author to
confirm (`check:direction`, and `check:scope-order` when the change touches `apps/web`).

```bash
npm run check:land-ready                  # against origin/main
npm run check:land-ready -- --base HEAD^  # when there is no origin/main, as in a CI checkout
```

Three rules it keeps, and undoing any of them is a one-line change that looks reasonable:

- a red the gate names in a file the landing does not touch is the base's: it is printed, and it does
  not block;
- a red the landing introduces fails;
- a gate that exits 2 could not run, and the script then exits 2, so an unverified scan never reads
  as clean.

CI runs it in the job that runs `check:members`. Until Actions is turned back on, the run before the
push is the only enforcement there is.
