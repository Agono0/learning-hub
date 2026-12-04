# Verifying your work on this box

Every item here has already produced a false result for someone working on this repo: a test that
looked green because it never loaded, a typecheck read as red because the machine killed it, a
timing quoted as a budget. Each one is written as what to run and what the wrong version looks like,
because a verification step that silently does not run is worse than no verification at all.

Every command here assumes a clone with dependencies installed. On an uninstalled tree nothing on
this page produces a verdict: `npm run typecheck` exits 1 with thousands of TS2307 "Cannot find
module" errors, which measures the tree, not your branch. A `Cannot find package
'typescript-eslint'` from `npm run lint`, or a `vitest` that will not execute, is the same signal.
Check that first:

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

## 2. Typechecking: what the command is, and what is possible here

`npm run typecheck` is not one compiler run and has no single verdict to give. It is a workspaces
loop over nine package `tsconfig`s, each `tsc -p tsconfig.json --noEmit`, plus a
`tsc -p tests/e2e/tsconfig.json` tail. So record the exit code of each of the nine and of the e2e
step, and report the set that completed against the set that did not:

> Eight of nine workspaces typechecked; `apps/web` was killed, exit 137, peak 1802 MB.

Use your own run's peak in place of the one there: the number is what makes the sentence evidence.

That is a true sentence. "Typecheck passed" over a partial loop is not, and neither is "typecheck
died". Quote the compiler per package, and say which binary ran, because they differ. Seven
workspaces - `apps/web`, `packages/core`, `packages/db`, `packages/ai-adapters`, `apps/cli`,
`apps/mcp` and `apps/server` - resolve the root `node_modules/.bin/tsc`: the root `package.json`
declares `typescript: npm:@typescript/typescript6@^6.0.2`, `apps/web` declares the same pin itself,
and the others inherit it. That is a caret range and not a version, so what
`node_modules/.bin/tsc -v` prints inside the package you are running is the only number to quote;
6.0.3 is what an install of this manifest resolved when this was written. `apps/extension` and
`apps/worker` declare `^7.0.2` and carry their own `node_modules/typescript`, so they run the native
binary, which replaces the process image and never sees `NODE_OPTIONS`. The `tests/e2e` tail that
`npm run typecheck` ends with runs on the root's JavaScript compiler too.

A binary you invoke yourself is not the package script. `node_modules/.bin/tsc -p tsconfig.json
--noEmit` and `npm run typecheck --workspace <package>` can reach different compilers, so if you
forced a binary, name the one you forced: a table of forced runs is not a table of what
`npm run typecheck` does. And do not go hunting a heap setting either way - no setting gives a
verdict on this box, which is 1993 MB in total (item 3).

A run that hit the wall has no verdict. `apps/web` dying just under the box's total memory, on a
single core, is a capacity wall rather than a code problem, so do not keep buying time against it:
run what fits, report what did not fit with its memory figure, and say plainly that the missing
verdict is left to the owner's side.

A run has to finish inside one bash call: a detached child is killed when the call returns, and the
per-call cap is 120 seconds. A long typecheck cannot be backgrounded and checked later.

For a scoped run, use the repo's own partition script: name the project and a pattern, and it
narrows what the compiler has to read.

```bash
bash scripts/project-partition-tsc.sh apps/web 'hud=src/components/QuickHudModal\.tsx$'
```

The arguments are `<project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]`. Each
run prints `files=` (what the config listed), `program=` (what the compiler actually read once
imports were followed), `exit=` and `peakRSS=`.

Three outcomes, never two. An exit 0 is clean, and the body quotes the invocation with it. A killed
run exits 137 and prints no typecheck result: that is **unmeasured**, not a pass and not a failure,
and it is reported as did-not-fit with the box's RAM, the run's peak RSS and the program count. A run
stopped by your own timeout reached no verdict either.

If a run reaches an error in a file that is byte-identical to `origin/main`, name it as `main`'s
state rather than counting it against your branch, and say which files they were.

For `apps/web`, the pattern has to name a component rather than a directory. The script's own header
records the measurements: an 854-file directory partition still peaked at 1794 MB and died at 16 s,
because the closure is the project, while a component-sized closure of about 2500 files completes at
about 1600 MB. `packages/core` is tighter still - a 1489-file `src/` partition is killed at 1689 MB,
because `types: ["vitest/globals"]` pulls the vitest type graph into every partition, so there a
partition has to be one component rather than a whole directory.

## 3. There are two compilers, and no heap setting gives a verdict here

Print the version before you conclude anything about a heap setting:

```bash
node_modules/.bin/tsc -v
```

- `6.0.3` is the JavaScript compiler, run by node. It reads `NODE_OPTIONS=--max-old-space-size`, so
  the setting arrives and moves its wall: its ceiling is node's default old-space limit, 1021 MB on
  this box (`node -e "console.log(Math.round(require('v8').getHeapStatistics().heap_size_limit/1048576))"`).
  Raising it does not buy a verdict, it walks the abort up the box: the default aborts near
  1020 MB, `--max-old-space-size=1400` aborts at 1385-1427 MB, 1500 reaches about 1.62 GB, and 1700
  is killed by the kernel. The wall moves from the compiler's default to the box's RAM and stops.
- `7.0.2` is the native one, reached through a launcher that replaces the process image with a Go
  binary. The variable never arrives, so the setting changes nothing: the same program at heap 1536,
  2048 and 3072 was killed at the same point, peaking at 1799, 1807 and 1802 MB, and it dies at
  about 1.8 GB, which is the box.

A controlled pair on this box settles the native case: `scripts/measure-typecheck.mjs` (in PR #1764)
recorded the same command on a tree at `f3dd2fb01` with no `node_modules`, native 7.0.2, as killed at
16.6 s with a 1822 MB peak across the process tree without a heap setting, and at 15.4 s with a
1815 MB peak with `NODE_OPTIONS=--max-old-space-size=6144`. Identical behaviour, because the flag
never arrives. That tree had no `node_modules`, so both peaks understate what a run on a real tree
costs.

Quote the version with any claim about the flag, because the two behave differently and two lanes
measuring opposite things about it are both right. A heap setting can move the JavaScript wall and
cannot touch the native one, so check which compiler you have before repeating anyone's claim about
the flag. What neither can do is produce a whole-tree verdict here: on a 1993 MB single-core box the
wall runs from the compiler's default to the box's RAM and stops, which is a capacity fact and not a
code fact. Report the peak, not the flag.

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

A tracked generated config may be deleted when it is named individually in the PR body, nothing references it, and it cannot work in any checkout (it hardcodes `/home/...` or points at a `/tmp` stub).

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

## 9. A rejected push leaves the pull request on the old head

Opening a pull request does not prove the remote branch is the tree you tested. A rebase after a
push makes the next `git push` a non-fast-forward, and the push exits non-zero while the pull
request is created perfectly well from the old head. Two merges went through that way in one night:
one carried a level function nothing called, the other lost a prune commit. So two checks, both
cheap, and neither optional:

```bash
# Before merging: the pull request holds the tree you gated.
git rev-parse HEAD                       # local head you ran the gates on
gh pr view <n> --json headRefOid -q .headRefOid   # or the API's .head.sha
# They must be the same sha. Not "close", not "it should be" - the same.

# After merging: the merged commit is the change you meant.
git fetch origin main
git rev-list --parents -n1 <squash-sha> | wc -w     # 2: one parent. A 3 means a merge commit
git diff --stat <squash-sha>^ <squash-sha>          # only your files, no deletions
git show origin/main:<file-you-changed> | grep <a-symbol-you-added>
```

A push that prints `! [rejected]` and a pull request that says "Create a pull request for ..." are
not success messages. Read the push exit code before you open the pull request, and compare the
head sha before you merge.

The parent count catches the other half: a merge request whose body failed to build sends nothing, so
GitHub falls back to its default merge method and creates a two-parent merge commit where the
procedure asks for a squash. Build the merge payload as a file rather than as an inline string, then
read the parent count and the diff back. Both checks cost nothing and neither can be inferred from
the word "merged" in the response.

## Reporting what you ran

For each command: the exact command, the file or project it covered, the exit code, and the peak if
it was a typecheck. A killed run is did-not-fit with its numbers. A run that never loaded its file
is not a result at all. Name the sha you ran on, because the tree moves under you - every count in
[`working-on-this-repo.md`](working-on-this-repo.md) carries the command that prints it for the same
reason.
