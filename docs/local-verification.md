# Local verification: the four commands

A command sheet for a lane that has to prove a change on a small box before a PR. The reasoning
behind each line is in [`working-on-this-repo.md`](working-on-this-repo.md) and
[`verifying-your-work.md`](verifying-your-work.md); this page is only what to type.

```bash
# 1. node 24, when the box ships 22
export PATH="$HOME/.local/node24/bin:$PATH" && node -v

# 2. the typecheck that fits
bash scripts/project-partition-tsc.sh packages/core/src practice=src/practice/
# apps/web has no useful region patterns; it is gated as bounded partitions
bash scripts/typecheck-web.sh

# 3. the gate runner
bash /tmp/gates.sh --no-dom

# 4. the tests that cover your change
npm run verify:changed
```

## 1. Node 24 on a box that ships 22

The root `package.json` declares `engines: node >=24` and CI runs `node-version: 24`. The box's
own node is v22.23.5, so anything installed or run under the default `PATH` is outside the
declared range.

```bash
cd /tmp
curl -fsSLO https://nodejs.org/dist/v24.23.0/node-v24.23.0-linux-x64.tar.xz
curl -fsSLO https://nodejs.org/dist/v24.23.0/SHASUMS256.txt
grep 'node-v24.23.0-linux-x64.tar.xz' SHASUMS256.txt | sha256sum -c -   # -> OK
mkdir -p "$HOME/.local/node24"
tar -xJf node-v24.23.0-linux-x64.tar.xz -C "$HOME/.local/node24" --strip-components=1
export PATH="$HOME/.local/node24/bin:$PATH"
node -v   # v24.23.0
npm -v    # 11.21.3
```

Checked on this box on 2026-12-04: tarball 32,290,768 bytes, sha256 OK, node v24.23.0, npm
11.21.3. Then install once in the tree you will run in:

```bash
npm install                      # in a worktree you keep
npm ci --ignore-scripts          # in a throwaway clone
```

`export PATH=...` lasts for one shell. Each bash call is a new shell, so put the export in the
same call as the run, or write it once into `~/.bashrc`.

## 2. The scoped typecheck that fits a 2 GB box

```bash
# one partition of one project
bash scripts/project-partition-tsc.sh packages/core/src practice=src/practice/ ai=src/ai/

# the same through npm (the -- is what passes the arguments through)
npm run gate:project -- packages/core/src practice=src/practice/

# prove the compiler is reading your worktree, not a symlinked main checkout
bash scripts/project-partition-tsc.sh packages/core/src practice=src/practice/ --probe

# capped heap, when you want the run to abort later rather than sooner
NODE_OPTIONS=--max-old-space-size=1536 bash scripts/project-partition-tsc.sh packages/core/src practice=src/practice/
```

The script writes its own config per partition: absolute `files`, absolute `paths`, the project's
own `types`, `skipLibCheck`, `noEmit`, `incremental: false`. It never emits `extends`, `include`
or `baseUrl`, because an inherited `include` or a base project graph is what pulls the whole tree
in. Do not hand-write a config that extends a project tsconfig and lists `files` without also
setting `include: []`.

Exit codes: **0** clean, **1** type errors, **2** usage or setup, **3** coverage shortfall (a
partial run, not a failure), **4** a cell was killed (did-not-fit, not a verdict).

Two numbers, never one: `files=` is what the partition listed, `program=` is what the compiler
read once imports were followed. Say which one you mean.

The run ends with one line worth quoting, and it answers both questions at once:

    verdict: partitions=12 completed=12/12 files_checked=6141/6141 uncovered=0 type_errors=0 killed=0 exit=0

The partition lines carry `tsc_exit=`, the compiler's own code for that one partition, which is not
the run's verdict: every partition can print `tsc_exit=0` and the run still exit 3.

A killed bucket with `program=0` is one file's type graph before it is the box. Read the other
partitions' peaks: when eleven of twelve sit near 1 GB on a 2 GB box and one dies at 1.8 GB, the
cause is in that bucket's imports, not in the partition count. `src/node/ai-settings.ts` importing
`@learning-hub/db` cost one bucket 1.8 GB until it named `db/client` and `db/schema` (#6348); the
same twelve buckets then peaked at 1196 MB with all twelve completed.

The land path squashes, so a branch head is not a sha main will ever have. `git merge-base
--is-ancestor <branch-head> origin/main` is false for work that landed, and a lane reporting "my
branch is green" is reporting a measurement of something that will not exist on main in that form.
Verify at the tip instead: fetch, confirm `git log -1` is the sha you are about to quote, and run
the command there. A green branch and a green main are two different measurements, and only the
second one is the tree.

The heap flag is inert on the native compiler: `--max-old-space-size` is only read by the
JavaScript compiler (`node node_modules/typescript/lib/tsc.js -p <project> --noEmit`). Treat it as
a way to move where a run aborts, not as a way to get a verdict.

### The closure scope, when the change is a handful of files

`scripts/typecheck-closure.mjs` builds a program rooted at the files you changed rather than at a
directory, which is what makes a typecheck affordable inside a lane on this box. On a 1993 MB / 1 CPU
box a program rooted at three changed files completes in about 70 s at about 1.5 GB, while the same
project as one program is killed at 39 s with 1.8 GB free. Cap the heap, or V8 takes the whole box
and the kernel kills it:

```bash
NODE_OPTIONS=--max-old-space-size=1536 node scripts/typecheck-closure.mjs --group <changed files>
```

A run that cannot resolve the workspace says so and exits 2 instead of printing a page of `TS2307`
for `@learning-hub/*` specifiers, so a genuine type error and a tree that was never installed do not
look alike (#5928).

Whole-package `tsc` is not a lane command on a box this size, at any heap setting. The measurements
are in [BUILD-MEMORY-CEILING.md](./BUILD-MEMORY-CEILING.md); when a run is killed, report
`did-not-fit`, never `clean`.

## 3. The gate runner

Three things go wrong when the checks are run as a list of commands by hand, and this script is
those three fixed:

- **No pipe between a runner and the status you check.** `vitest ... | grep` reports grep's
  status, so a failing test inside a green-looking grep line passes. `set -o pipefail`, and every
  suite writes a log file whose own exit status is what counts.
- **A suite that did not run cannot call itself green.** The last two lines name every suite that
  ran and every one that did not; skipping the dom suite exits **3**, not 0.
- **A parse failure comes first.** A file esbuild cannot build must not reach main, and a duplicate
  declaration is a semantic error the TypeScript parser accepts, so `check:parses` runs before any
  static check.

```bash
#!/bin/bash
# Merge gate set. Usage: gates.sh [--no-dom] [--core-full] [--tsc <dir> <name=pattern> ...]
set -o pipefail
cd "$HOME/lh" || exit 2
dom=1; corefull=0
while [ $# -gt 0 ]; do case "$1" in
  --no-dom) dom=0; shift ;; --core-full) corefull=1; shift ;; *) break ;; esac; done
fail=0; ran=""
strip(){ sed 's/\x1b\[[0-9;]*m//g' "$1"; }
tally(){ strip "$1" | grep -E "Tests +[0-9]+ (failed|passed)" | tail -1 | tr -s ' ' | sed 's/^ //'; }
failing(){ strip "$1" | grep -E "^ FAIL " | sed -E 's/^ FAIL +//; s/ >.*$//' | sort -u | head -12; }
run(){ n="$1"; shift; if "$@" >/tmp/gate-$n.log 2>&1; then echo "ok   $n"; ran="$ran $n";
  else echo "FAIL $n"; tail -6 /tmp/gate-$n.log | sed 's/^/     /'; fail=$((fail+1)); ran="$ran $n!"; fi; }
suite(){ local n="$1" d="$2"; shift 2; ( cd "$d" && "$@" ) >/tmp/gate-$n.log 2>&1; local rc=$?
  local t; t=$(tally /tmp/gate-$n.log)
  if [ "$rc" = "0" ]; then echo "ok   $n ${t:+($t)}"; ran="$ran $n"
  else echo "FAIL $n (rc=$rc) ${t:+($t)}"; failing /tmp/gate-$n.log | sed 's/^/     failing: /'
       fail=$((fail+1)); ran="$ran $n!"; fi; }
run parses node scripts/check-esbuild-parses.mjs
run dupexports node scripts/check-duplicate-exports.mjs
run dupkeys node scripts/check-duplicate-keys.mjs
run ambiguity node scripts/check-export-ambiguity.mjs
run barrels node scripts/check-barrel-imports.mjs
run migrations node_modules/.bin/tsx scripts/check-migration-order.ts
run i18n-parity node_modules/.bin/tsx scripts/check-i18n-parity.mjs
run i18n-keys node_modules/.bin/tsx scripts/check-i18n-keys-used.mjs
run motion node scripts/check-motion-adoption.mjs
suite nav apps/web ../../node_modules/.bin/vitest run tests/nav.test.ts tests/nav-i18n.test.ts
suite core-i18n packages/core ../../node_modules/.bin/vitest run \
  tests/i18n-lanes.test.ts tests/i18n-lane-registry.test.ts tests/i18n-console-keys.test.ts
[ "$corefull" = "1" ] && suite core packages/core ../../node_modules/.bin/vitest run
[ "$dom" = "1" ] && suite dom apps/web ../../node_modules/.bin/vitest run --config vitest.dom.config.ts
notrun="typecheck, lint, e2e, the web route suites (vitest run in apps/web), other packages' suites"
[ "$dom" = "1" ] || notrun="the web dom suite (--no-dom), $notrun"
[ "$corefull" = "1" ] || notrun="the full core suite (--core-full), $notrun"
echo "gates: fail=$fail  ran:$ran"
echo "gates: NOT run -> $notrun"
if [ "$fail" = "0" ] && [ "$dom" = "1" ]; then exit 0; fi
if [ "$fail" = "0" ]; then exit 3; fi
exit $fail
```

Save it as `/tmp/gates.sh`, `chmod +x`, run it in the worktree you are gating. The whole set takes
about 60 s; the full core suite is opt-in because it does not fit a 2 GB box in one shot.

The repo's own full static set is `npm run check:members` (30 checks, several minutes) and
`npm run check:ci` adds the dom suite to it. The runner above is the fast subset that catches the
failures lanes actually ship.

## 4. Vitest per project

There is **no root vitest config**, so `npx vitest run <file>` from the repo root uses the 5000 ms
default and drops the package's path aliases. Always go through the package's own script:

```bash
npm test --workspace @learning-hub/core                              # 30 s timeout
npm test --workspace @learning-hub/db
npm test --workspace @learning-hub/worker
npm test --workspace @learning-hub/web                               # apps/web/tests, node env, 120 s
npm run test:dom --workspace @learning-hub/web                       # apps/web/tests/dom, happy-dom
npm test --workspace @learning-hub/cli
npm test --workspace @learning-hub/mcp
npm run test:e2e -- tests/e2e/tier1-features/api-review.test.ts      # one E2E file
npm run test:ui --workspace @learning-hub/web -- tests/ui/smoke.spec.ts
```

One file, through the package script (`--` passes the path to vitest):

```bash
npm test --workspace @learning-hub/web -- tests/route-access.test.ts
npm run test:dom --workspace @learning-hub/web -- tests/dom/theme.test.ts
```

A suite that cannot load reports its files as **skipped**, which reads as green and covers
nothing. Say how many files failed to load. `npm run verify:changed` groups the branch's changed
files by workspace, runs the partitions and the covering test files, and prints one table with
file, partition, exit and peak RSS; it exits non-zero on `did-not-fit`, `timed-out` and `not-run`,
and writes `.verify-changed/report.json`.

## 5. check:wiring and check:deps: what they cost here

Measured on the 1 CPU, 2 GB box on 2026-12-04, one part at a time from a warm tree:

| part                                                                | seconds |
| ------------------------------------------------------------------- | ------- |
| `knip --production`                                                 | 20      |
| `knip` with tests counted                                           | 33      |
| `depcruise apps packages`                                           | 88      |
| `check:wiring` end to end, with the depcruise result already cached | 32      |

**Read this as an estimate.** No single uncached `check:wiring` run has been timed on this box from
start to finish. The tool calls here are capped at 120 s and kill what is left running when a call
returns, so the one number that exists is the sum of the parts: about 33 + 88, so **roughly 2 to
2.5 minutes cold**. The earlier "killed at 115 s" was this: the run was nearly done, not stuck.
Give it 3 minutes, not 60 seconds.

`check:deps` and `check:wiring` used to each run `depcruise apps packages` (88 s twice). They now
share one run through `scripts/depcruise-shared.mjs`, keyed on HEAD, the diff, the untracked file
names and the cruiser config. Whichever runs second reads the stored result (`check:deps` then
takes under a second, and prints "(shared run reused)"). The cache lives in
`node_modules/.cache/depcruise-shared`; delete it to force a fresh run.

`check:wiring` exits 1 when dependency-cruiser reports an error-severity rule, which is the same
list `check:deps` prints (8 errors on main at e1d55f0a9, e.g. `prod-not-to-tests`). Its 21 controls
pass; a red exit with 21/21 controls is the dependency errors, not a broken checker.

### What `knip` ignores, and why

`knip.json`'s `ignore` list carries patterns, not paths, and each one names a class of file that no
specifier can reach by construction. `**/*.d.mts` is the first of them. `**/*.css.d.ts` is the same
shape one level down: a side-effect stylesheet import, `import './globals.css'`, resolves to
`globals.css.d.ts` beside the stylesheet, so the declaration is read by the compiler and by nobody's
import statement. A scan that reads specifiers sees an orphan and reports it as an unused file.

The pattern stays narrow on purpose. A blanket `**/*.d.ts` ignore would silence the report for
every declaration file, including one that really is orphaned, which buys a green with a blind
spot. `apps/web/app/globals.css.d.ts`, `apps/web/app/exam-sim/result/print.css.d.ts` and
`apps/web/app/s/[publicId]/print.css.d.ts` are the three that prompted it (#3050).

The rest of `knip.json` carries the same kind of reason, written here because JSON has no comments:

- **`packages/core` entry is `src/**/*.ts`, with no `includeEntryExports`.** core's `package.json`
  `exports` maps `"."` to `src/index.ts` and `"./*"` to `src/*.ts`, and apps import it both ways
  (`@learning-hub/core` and deep paths such as `@learning-hub/core/i18n/index`). Every file under
  `src` is a published subpath, so every file is an entry, and an entry's exports are its public
  API, not dead code. The old `src/index.ts` entry with `includeEntryExports: true` reported every
  export reached only through a deep path as unused (11,156 of 14,503 unused exports). The cost of
  the honest setting is that knip no longer reports an unused export inside core. That needs a
  separate decision about which core modules are really public.
- **`apps/web` ignores `**/*-lanes.ts`.** A surface manifest is found by file name and read as data
  by `scripts/check-surface-lanes.mjs` (its `MANIFEST` pattern is `-lanes.ts$`) and by the manifest
  tests, so no import reaches it. It is a class of file no specifier reaches, like the `.d.mts` above.
- **`apps/web/src/components/FlowStatePanel.tsx`.** Kept on disk and mounted nowhere on purpose:
  `apps/web/tests/flow-state-no-fabricated-numbers.test.ts` asserts that `/focus` and
  `FocusLifecycle` do not contain the name and that the file still exports the component, because
  the card used to print numbers nobody measured (#2258). knip reporting it as an unused file is
  true, and that test is what keeps the state honest, so the ignore keeps the ratchet counting what
  it was built to count instead of re-reporting a known state.
- **`ignoreIssues` silences one issue type in two files.**
  `apps/web/src/components/diagnostics/unchecked-copy.ts` exports `UncheckedCopyShape` and
  `apps/web/src/components/pages/PublishDialog.tsx` exports `PublishState`, and each one's only
  reader is a test (`apps/web/tests/unchecked-copy-inventory.test.ts`,
  `apps/web/tests/pages-publish-control.test.ts`). `apps/web/tests/**` is not in that workspace's
  `project` list, so a test's import never counts and knip reports both as unused exported types.
  `testFacing` in the baseline is the sanctioned place for an export whose only reader is a test,
  but it already holds the five entries `TEST_FACING_LIMIT` allows, and it subtracts from
  `Unused exports` rather than from `Unused exported types`; a sixth and seventh entry would make
  the list the finding instead of the exemption. The ignore is scoped to `types` rather than to the
  files: an unused file, dependency, value export or duplicate export in either one still reports.
- **`apps/web/src/ui/lane-catalogs/subsets/src-components--t1-schedule-sitting.ts`.** Generator
  output: `scripts/gen-surface-catalogs.mjs` writes that directory, and the lane it is named for is
  registered in `packages/core/src/i18n/catalogs/lanes/files.ts:965`. No specifier reaches a subset,
  so knip reports it. The ignore is one file rather than the directory on purpose: `subsets/**` would
  take the unused-file count from 553 to 86 and hide 467 generated files from the ratchet, which is a
  larger decision than this one. Whether the generator should emit this subset at all is open.
- **Root `ignoreDependencies`** (`@playwright/test`, `playwright`, `postcss`, `@tailwindcss/postcss`,
  `tailwindcss`, `fflate`): the `scripts/` render, shots and manifest tools import
  them but the root package does not list them; they resolve from the workspaces' installs.
  `better-sqlite3` is deliberately not in the list: knip matches ignored dependencies by name across
  workspaces, so listing it hid a real gap in `packages/core/src/anki.ts:1123`, which imports it
  without declaring it.
- **Root `ignoreBinaries`** (`google-chrome`, `pdfinfo`, `pdftotext`, `pdftoppm`): the print-render
  scripts shell out to them. They are system tools, not packages.
