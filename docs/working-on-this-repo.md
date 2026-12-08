# Working on this repo: the commands that work, and the files that bite

Written for a lane, human or agent, that is about to open a PR on this tree. It is the
practical companion to [`AGENTS.md`](../AGENTS.md) (the rules) and
[`CONTRIBUTING.md`](../CONTRIBUTING.md) (the setup and the standards). Read those first; this
page exists because three things about this repo are not obvious from them:

> **There is no CI on a pull request in this repository.** `ci.yml` and `native-check.yml` both
> trigger on a push to `main` only, so "a green CI run" is not a gate that exists for any branch.
> Waiting for checks that are never going to start is the most expensive mistake a lane makes
> here. What to run instead, and what to say in the PR body, is [section 2](#2-what-verifies-your-work-now).

1. **A branch gets no CI.** The `on:` block of `.github/workflows/ci.yml` has
   `push: branches: [main]` and `workflow_dispatch`, and no `pull_request` trigger; the decision
   is recorded in `DECISIONS.md` under `2026-12-02 - CI runs on main only`. So nothing verifies a
   PR head but the person who opened it, and what a PR body says it ran is the only evidence of
   what was checked.
2. **The typecheck is the part that does not fit on a small box.** A whole-project run dies at
   around 1.7 GB on a 2 GB machine, and a killed compiler is not a red branch. There is a
   measured way to run a scoped one, below.
3. **Several files are generated or append-only, and getting one wrong fails a test on `main`
   later rather than on your branch.** They are listed with the exact symptom in
   [the files that bite](#4-the-files-that-bite).

Everything here was read out of the tree, and every command names a script that exists in a
`package.json`. Where a number is quoted (peak memory, timeouts, counts) it comes from the file
named next to it, not from memory.

## 1. First install

Requirements: **Node ≥ 24** (root `package.json` `engines`, and CI runs `node-version: 24`) and
npm 11.

```bash
npm install
npm run db:push    # creates the SQLite schema at data/learning-hub.db
npm run db:seed    # quotes, achievements, defaults — idempotent
npm run dev        # http://localhost:3000
```

### When the install is killed on a small box

`npm ci` - with or without `--omit=optional` - dies on a 2 GB box before it finishes: measured
`oom-kill ... task=npm ci` at 1.46 GB anon RSS, with `node_modules` left at 1.5 GB and looking
installed. What it leaves is one optional native binary short, and the symptom shows up at the run
rather than at the install: vitest exits with `Cannot find module '@rollup/rollup-linux-x64-gnu'`,
required from `node_modules/rollup/dist/native.js`.

One package repairs it, with no reinstall:

```bash
npm i --no-save @rollup/rollup-linux-x64-gnu    # 8 s on this box
```

Measured on 2026-12-05 against `main` `02520e002`: after that command the DOM suite ran from a tree
whose `npm ci` had been killed - 4 files, 120 tests, vitest 5.1.0. `--omit=optional` is exactly
what drops this binary, so the two facts belong together: if you omit optional dependencies to fit
in memory, expect to add this one back before you run anything.

`data/learning-hub.db` is your dev database. The test suites never touch it: each E2E file clones
it into `data/test-dbs/` before module imports run (`tests/e2e/helpers/setup.ts`), and deletes
the clone afterwards.

## 2. What verifies your work now

A one-page command sheet, for when you only want what to type: [`local-verification.md`](local-verification.md) (node 24 on a box that ships 22, the scoped typecheck, the gate runner, vitest per project).

The traps that make a verification step silently not run - a test command that never loads the
file, a typecheck the box kills, a timing quoted as a budget - are in
[`verifying-your-work.md`](verifying-your-work.md). This section is what to run; that page is what
goes wrong when you run it the plausible way.

| Command                                                        | What it covers                                                          | Notes                                                                                                           |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run verify:changed`                                       | the typecheck and the tests that cover what the branch changed          | The one command to run before a PR body. See below for what it refuses to call green.                           |
| `npm run typecheck`                                            | every workspace's own `tsc -p tsconfig.json --noEmit`, then `tests/e2e` | The whole tree in one go. `apps/web` alone is 5368 files by its own resolved list.                              |
| `npm run typecheck --workspace @learning-hub/web`              | `apps/web` only                                                         | Six bounded partitions via `scripts/typecheck-web.sh`; one whole-project program needs more heap than CI gives. |
| `bash scripts/project-partition-tsc.sh <dir> <name=pattern> …` | one partition of one project's own resolved file list                   | The scoped gate. Prints `files=` (what it listed) and `program=` (what the compiler read).                      |
| `npm run lint`                                                 | ESLint over the tree                                                    | No type graph; cheap.                                                                                           |
| `npm run format:check`                                         | Prettier (`printWidth` 100)                                             | Also cheap, and the usual reason a docs-only PR is red.                                                         |
| `npm run gate:project -- <dir> <name=pattern> …`               | the same script, through npm                                            | The `--` is what passes the project and partitions through to the script.                                       |

### `npm run verify:changed` — the one command, and what it will not claim

`scripts/verify-changed.mjs` reads the files the branch changed (merge-base against `--base`,
default `origin/main`, plus uncommitted work), groups them by workspace, runs
`scripts/project-partition-tsc.sh` once per partition, finds the test files that cover those files
and runs them through the workspace's own vitest, then prints one table: file, partition, exit,
peak RSS, verdict. It also writes `.verify-changed/report.json` (gitignored).

It is built to refuse a false green, which is the part to read before quoting it:

- A run the box killed (exit 137, 134 or 135) is `did-not-fit`; a run that never finished is
  `timed-out`; a test command that could not start is `not-run`. None of those exits 0, and the
  report carries `verified: false`.
- It does not trust the partition script's exit code. A changed-file run is always a partial run,
  and that script exits 3 on a partial run by design, because its union line reports the project
  files no partition covered. The per-partition `exit=` lines are the verdict.

### The scoped typecheck, and how to report it

`scripts/project-partition-tsc.sh` builds a files-only config from the project's own
`tsc --showConfig` list, runs one program per partition, and then reports coverage: files in two
partitions, and project files no partition matched, are reported. Exit codes: 0 clean, 1 type errors,
2 usage or setup error, 3 coverage shortfall, 4 a cell was killed (did-not-fit, not a verdict on the
code). Read its header
before using it — it is the measured record, and it is longer than this page for a reason.

`--buckets=<n>` needs no patterns: it sorts the project's own resolved list and deals it round-robin
into n partitions, so the coverage is total by construction. Use it when the project is one flat
directory of many files and no region patterns are worth writing — `apps/web`, whose `tests`
directory holds about 1200 test files at its root, is typechecked that way:

```bash
# a project with no useful region patterns: n bounded partitions of its own file list
bash scripts/project-partition-tsc.sh apps/web --buckets=6

# one component of a package, on a box that cannot take the whole project
bash scripts/project-partition-tsc.sh packages/core/src practice=src/practice/ ai=src/ai/

# prove the compiler is reading your worktree and not a symlinked main checkout
bash scripts/project-partition-tsc.sh packages/core/src practice=src/practice/ --probe
```

What the header measures on a 1993 MiB box, and the reason to partition at all:

- `apps/web`, whole project, files-only config: completes, peak ~1517 MB.
- `packages/core/src/**` (1489 files): killed, exit 137, peak 1689 MB — does not fit.
- `packages/core/tests/**` (887 files): killed, exit 137, peak 1692 MB — does not fit.
- One core source file and its closure: exit 0, program 2911, peak 1672 MB — fits.

The rules that follow, and they are the house standard (both recorded in `DECISIONS.md`):

- **A kill is `did-not-fit`, never red.** Exit 137 with zero diagnostics is the kernel killing
  the compiler. Report the box's RAM, the peak RSS and the program count, and say the cell is
  unverified. Do not retry until something exits 0.
- **Say which number you mean.** `files` is what the partition asked for; `program` is what the
  compiler actually read once imports were followed. Two lanes quoting different ones look like
  a contradiction and are not.
- **The heap flag is inert on the native compiler.** `--max-old-space-size` is never read by an
  ELF binary. The JavaScript compiler does read it, and the owner's line for that is
  `NODE_OPTIONS=--max-old-space-size=1600 node node_modules/typescript/lib/tsc.js -p <project> --noEmit`,
  recorded here as completing the db projects in 48-60 s at 1.54 GB peak on a 2 GB box. That line
  was tested verbatim at `main` `13a7b0d8` on this box on 2026-12-03 and did not complete:
  `packages/db` exited -9 (SIGKILL) at 55.05 s with a 1676 MB peak and zero diagnostics, which is
  no verdict. So treat the setting as a way to move where a run aborts, not as a way to get one.
  Two caveats, in the other direction: this box runs node v22.23.5 against `engines: >=24`, so a
  newer runtime may behave differently, and the run used a throwaway clone installed with
  `npm ci --ignore-scripts` rather than the shared tree.
- **A green run has to prove it measured your worktree.** Print
  `require.resolve('@learning-hub/core/package.json')` from inside the worktree under test, and
  plant a deliberate type error in one of its files and see the compiler name it. A worktree
  whose `node_modules` symlinks to the main checkout measures `main`'s code, not yours.

## 3. Tests that actually run

There is **no root vitest config**. `npx vitest run <file>` from the repo root therefore runs
with vitest's 5000 ms default and without the package's path aliases — that is the "flake" that
has cost lanes an evening more than once (`DECISIONS.md`, `2026-12-02 - A bare vitest run from
the repo root uses the 5 s default`). Always go through the package's own script.

| Command                                                                   | Suite                           | Timeout                                               |
| ------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------- |
| `npm test --workspace @learning-hub/core`                                 | `packages/core/tests`           | 30 s                                                  |
| `npm test --workspace @learning-hub/db`                                   | `packages/db/tests`             | 30 s                                                  |
| `npm test --workspace @learning-hub/worker`                               | `apps/worker`                   | 30 s                                                  |
| `npm test --workspace @learning-hub/web`                                  | `apps/web/tests`, node env      | 120 s                                                 |
| `npm run test:dom --workspace @learning-hub/web`                          | `apps/web/tests/dom`, happy-dom | 120 s                                                 |
| `npm test --workspace @learning-hub/cli`                                  | `apps/cli`                      | 60 s                                                  |
| `npm test --workspace @learning-hub/mcp`                                  | `apps/mcp`                      | 60 s                                                  |
| `npm run test:e2e -- tests/e2e/tier1-features/api-review.test.ts`         | one E2E file                    | 30 s. Not yet shown to scope to one file on this box. |
| `npm run test:ui --workspace @learning-hub/web -- tests/ui/smoke.spec.ts` | one Playwright spec             | —                                                     |

One file, through the package script (`--` passes the path to vitest):

```bash
npm test --workspace @learning-hub/web -- tests/route-access.test.ts
```

Notes that save a wrong conclusion:

- **A test that asserts Arabic text containing a number strips the isolates first.** The product
  wraps every interpolated value in bidi isolate marks (U+2066–U+2069) so a digit run cannot reorder
  the sentence around it; the marks are correct and invisible, so the literal without them is what
  is wrong. Use `stripIsolates` from `@learning-hub/core/i18n/isolate` rather than a local
  `.replace()`.
- **A skipped test file is a failure.** A suite that cannot load reports its files as skipped,
  which reads as green at a glance and covers nothing. Say how many files failed to load.
- **E2E runs one file at a time** (`fileParallelism: false` in `vitest.e2e.config.mjs`) so SQLite
  file locks cannot collide. That is why the suite is slow, not a symptom.
- **The two accessibility fixture specs need a dev server.** Their `/dev/accessibility-*` routes
  return 404 in the production bundle the Playwright shards serve, so CI runs them in the
  `ui-dev-a11y` job; in a production run only `accessibility-fixture-production.spec.ts` applies.
- **[`known-red-baseline.md`](known-red-baseline.md) is a snapshot, not a standing exemption.**
  It records the failures of one full run (2026-12-02, main `99533427c`, run 46782138836). With
  no PR CI nothing refreshes it, so treat it as history and check the current run.

## 4. The files that bite

Each of these has already cost someone a red `main`, a duplicated entry, or a route that worked in
the browser and 404'd in the native hub. [`guards-not-in-the-merge-path.md`](guards-not-in-the-merge-path.md)
tells that story once, properly.

Every count in this section has the command that prints it beside it, so none of them has to be
taken on trust, and none of them is worth arguing with: run the command. The values quoted are as of
`main` `eb868b0f` and move with every merge.

### `apps/web/tests/fixtures/undeclared-routes.json` — the route-access baseline

`public` (31) and `undeclared` (824), from one command:

```bash
jq '{public:(.public|length), undeclared:(.undeclared|length)}' \
  apps/web/tests/fixtures/undeclared-routes.json
```

It is **generated: never hand-edit it.**
`npm run gen:route-baseline` rewrites it from the real route tree, using `PUBLIC_ROUTES` and
`GUARDED_ROUTES` in `packages/core/src/permissions/guard.ts`.

`npm run check:route-baseline` runs that generator in `--check` mode and fails when the fixture no
longer matches the tree; it is part of `npm run check`.

`apps/web/tests/route-access.test.ts` fails both ways: for a route that is neither public nor
listed, and for a listed route that has since become public, because the list may only shrink. A
route that exists only on your branch is red until the baseline is regenerated on `main` after
your merge — say that in the PR instead of adding the route by hand.

The `_comment` field inside the fixture is copied through by the generator, so it still names open
PRs 351-387 and is stale.

### `apps/web/src/server/handlers/**/route.ts` — every handler declares its access

Each handler module carries one declaration, derived from the gate call it already makes:

```ts
const access = { public: false, scope: 'workspace-member', capability: 'content.read' } as const
```

It is a plain `const` and not an export. Nothing imports it - the check reads the file and a reader
reads the file - and an unused export is exactly what knip counts, so exporting one per handler
would raise the unused-exports ceiling by a thousand and hide the next real finding under it. The
check fails a declaration that carries `export`.

- `public: false` when the file, the handler it re-exports, or a helper it calls one hop down
  resolves a caller; `true` only for a surface that answers before anyone has a session.
- `scope` is what the gate call proves, not what the handler later reads: `workspace-member` (a gate
  proves membership of, or a seat in, a named workspace), `possession` (a token or hash in the
  address is the credential), `actor` (a verified caller and nothing more), `public` (no gate).
- `capability` is the id the gate names; several ids are `capabilities: ['content.read', 'content.edit']`.

`npm run check:access-declarations` fails for a handler with no declaration, and the message carries
the declaration to add. Write it with the same script, which derives it from the gate:

```bash
node scripts/check-access-declarations.mjs --write             # every handler, from its own gate
node scripts/check-access-declarations.mjs --print 'pages/[id]' # what one handler would say
```

A handler that calls no gate the check knows is left alone and named on the last line: it has nothing
to derive from, and a declaration invented for it would state an access nobody proved. Declare it
public with a reason in `scripts/access-exemptions.json`, or add the gate.

### Routes that name no capability, and why

Most handlers name the capability they need. The rest fall into three groups, and the third is the
one to read before adding a gate to one of them.

- **The caller is the only subject.** A route that reads or writes the caller's own row asks for no
  capability: their profile, their preferences, their sessions, their API keys, their own learner
  record and certificates, their reading position and bookmarks, their own social identity. The
  verified actor is the bound, and a capability there would refuse a person their own data.
- **A member-visible fact.** `workspace/region`, `me/handle-available` and `print/capability` answer
  something every member may see, one boolean or one region at a time. A capability would refuse the
  members who need the answer and bound nothing.
- **Waiting on a model the catalog cannot express.** `course-authoring` and `curriculum/moderation`
  keep `courses.staff`. A teacher is an editor, so the gate a teacher needs is a course-scoped seat
  rather than a role grant, and granting `editor` instead would widen access to marks and holds in
  exchange for nothing. That work is course assignment in capability resolution, it waits on the
  curriculum programme, and it should not be re-litigated here as a route-level gate.

### The lane catalogs — one hand-written file per lane, the rest generated

A new string is authored in exactly one place: its lane module,
`packages/core/src/i18n/catalogs/lanes/<lane>.ts` (the `en` map) with `<lane>.ar.ts` (the `ar` map).
The files beside them - `en-lanes.ts`, `ar-lanes.ts`, `files.ts`, `lane-loaders.mjs`,
`lane-loaders.d.ts` - are written by `node scripts/gen-lane-catalogs.mjs`, and the per-surface
subsets under `apps/web/src/ui/lane-catalogs/subsets/` are written by
`node scripts/gen-surface-catalogs.mjs` from the `t('...')` calls a surface's files make.

Adding a key to a lane module needs no generator run at all; the generated files import the lane
modules rather than holding their keys. A new lane file, or a lane split into `<lane>.ar.ts`, needs
`gen-lane-catalogs`. A new call site needs `gen-surface-catalogs`, or the page paints the dotted
key. Both `--check` modes exit 1 when their output is stale:

```bash
node scripts/gen-lane-catalogs.mjs --check
node scripts/gen-surface-catalogs.mjs --check
```

Three PRs (#6407, #6410, #6616) put their key into the generated output instead. Each conflicted in
files other lanes edit too, and `gen-lane-catalogs` still said "lane registry is current" with the
key missing, because it never reads those files back. Where a string goes, with the commands that
prove it: [`lane-catalogs.md`](lane-catalogs.md).

### `apps/web/src/hub/handlers-registry.ts` — every route, or the native app 404s

Each API route is registered with `add()`, and `apps/web/tests/hub-registry.test.ts` enforces it.
An unregistered route answers in the browser and 404s in the native hub, which is the same code
path. On a merge, a registry entry whose route file is not in the tree still looks implemented:
after any union-resolve of this file, check that every added path exists in the merged tree
(`DECISIONS.md`, `2026-12-02 - After any union-resolve of a shared file, check the tree`).

Two newer checks cover the other direction, and both are in `npm run check`:
`npm run check:handler-reachability` fails on a handler module that no app route imports, and on an
exemption in `scripts/handler-reachability-exemptions.json` that has no reason or no longer
applies; `npm run check:route-handlers` loads every route's handler module and asserts that each
name the route re-exports is a function, public routes included, so a route over a stale import
fails here instead of at the first request.

### A new `page.tsx` — four things in the same PR

Three gates went red on main in one night for exactly this reason: `/reading/studio`, `/reading/split` and `/reading/lists` each arrived without a row, and `/settings/capture` after them. A PR that adds a page adds all four, and a review blocks on a missing one:

| what                                    | where                                                                                             | who notices                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| a route title entry                     | `ROUTE_TITLE_KEYS` in `apps/web/src/lib/route-titles.ts` (or `OWN_METADATA_ROUTES` with a reason) | `tests/route-titles.test.ts` fails by route name                |
| a motion blueprint row                  | the placement map in `docs/motion-blueprint.md` §6.2, one row per route                           | `tests/motion-coverage.test.ts` fails by route name             |
| a nav entry, or a link people can reach | `ALL_NAV_ITEMS` in `apps/web/src/components/nav.ts`, or the page that links to it                 | review only: no test covers every page, so a reviewer checks it |
| its English and Arabic keys             | the lane catalogue, in both locales; the title key must exist in both and stay within 60 chars    | `check:i18n` and `tests/route-titles.test.ts`                   |

A title may reuse the page header's own key rather than a new one. Titles must be distinct per route.

### `scripts/module-callers-baseline.json` — the wiring ratchet, and only ever down

`npm run check:callers` (part of `check:members`) fails on a module with no reader that the baseline does not list, on a baseline line for a module that now has a reader, and on a baseline that grew against its base. A PR that wires or deletes modules runs `npx tsx scripts/module-callers.mjs --ratchet --prune-baseline` on the head it merges, because the file changes under every merge to main. On a conflict in the baseline, take main's file and prune again.

Growth has one way in, and it is written down. When a change makes many true lines appear at once (a barrel stops re-exporting a domain, a landing brings modules nobody wired yet), the same PR adds them to `modules` and records the cause in the file's `reasons`:

```json
{
  "at": "7bbf5573",
  "prefixes": ["packages/core/src/audio/"],
  "why": "the root barrel stopped re-exporting this domain"
}
```

`prefixes` covers a module exactly or, ending in `/`, everything under that directory. A grown line that no reason covers still fails the gate, and a reason with an empty `why` covers nothing, so the exception is a sentence someone wrote and a reviewer can read, never a silent bump. `--write-baseline` keeps the reasons it finds; a rewrite does not erase the record.

### A merge is not resolved until `check:conflict-markers` is green

`npm run check:conflict-markers` reads every tracked file and fails on a line that still holds a
`<<<<<<<`, `=======` or `>>>>>>>` marker. A `=======` on its own is a markdown setext underline and is
ignored unless the same file also holds a `<<<<<<<` line, so the check has no false positives in the
docs. Nothing else catches this before a push: an unresolved merge is not a type error, and esbuild
only notices when a test happens to import the broken module, which is on someone else's run.

### `packages/db/src/migrations/` and its `index.ts` — numbers are assigned at merge

One file per migration, `NNN-name.ts`, exporting `<name>Migration`, appended to `MIGRATIONS` with
its number in a comment. The number is **provisional until merge**: it is assigned as `main`'s
max + 1 (534 at that sha), and a renumber commit in your history comes out in the rebase. A
head never renumbers a migration, because a rename of a file that is already on `main` is a schema
rollback that passes every gate. `npm run check:migration-order` checks the order.

The counter is the highest-numbered file in the directory:

```bash
ls packages/db/src/migrations | grep -E '^[0-9]{3}-' | sort | tail -1
```

### `packages/core/src/i18n/catalogs/en.ts` and `ar.ts` (plus `lanes/`) — parity is a gate

`npm run check:i18n` fails on a key in one catalogue and not the other, an empty value, unbalanced
braces or a bad plural block (Arabic needs all six categories), and `{name}` placeholders that
differ between `en` and `ar`. `npm run check:numbers` and `npm run check:arabic` cover numerals and
Arabic text quality.

### `AI_FEATURES` + `MANUAL_MODES` — a pair, not two lists

`packages/core/src/ai/transport.ts` (`AI_FEATURES`) and `packages/core/src/ai/manual.ts`
(`MANUAL_MODES`). A new AI feature is added to both, or the manual-mode test fails: the app has to
work with `provider: 'none'`.

### PR bodies, commit messages and comments — built from a file, never a double-quoted string

Prose with backticks or `$` in it is not safe in a double-quoted shell string: the shell runs it.
A PR body built with `-d "{\"body\":\"… `file.ts` …\"}"` executes `file.ts`, and its error text lands in
the body instead of the sentence. Build the text in a file or a quoted heredoc (`<<'EOF'`), then pass
the file (`--body-file`, `--data-binary @file.json`, `--message-stdin`). Same for a commit message
(`-m` only for one plain line; otherwise `-F file`) and for a comment. Nothing in the body is worth
the minute of red that a backtick costs.

### `docs/decisions/DECISIONS.md` — append-only

Append at the end, four fields (Decision, Why, Scope, Status), never edit or delete a block. A
decision that changes gets a new block that says which one it supersedes. Conflicts are certain
and are resolved by keeping both, ordered by date. The file says of itself that it records
decisions and does not confer authority.

### `docs/ui-design-signature.md` and `.claude/skills/ui-signature/SKILL.md` — the design law

Load it before any UI work. Danger is rose through the `--danger-*` tokens: `bg-red-100
dark:bg-red-900` fails the design-law test.

### `tests/quarantine.json` and `npm run check:tests` — a quarantine is a promise

An entry needs an owner, a reason worth reading, a deadline that has not passed, and a file that
still exists. The same check fails on a fixture that carries a real mail-provider address.

### `docs/spec-inventory.md` — the spec folder is gone

`docs/product-spec` was removed before the 0.1 alpha. The record is `docs/spec-inventory.md`: every
path the folder named that the tree does not contain, with the pages that name it and the nearest
same-name file. `check:spec` and `scripts/spec-status-census.mjs` were retired with the folder; a
gate that measures zero folders is a green light over nothing.

Four more gates read the folder and were retired with it in `97ddee9`, replaced by nothing:
`check:spec-13-manifest`, `packages/core/tests/spec-registry-ratchet.test.ts`,
`packages/core/tests/spec-honesty-ratchet.test.ts` and `apps/web/tests/spec-test-map.test.ts`. They
are deleted rather than skipped. What they leave behind says so: the two baselines
(`spec-honesty.baseline.ts`, `spec-registry.baseline.ts`) are records with no writer, which
`scripts/baseline-quantities.json` states, and `scripts/rebaseline-ratchets.ts` prints that the
folder is absent and leaves the spec baseline alone instead of re-baselining it to the archive it
can still read.

### `.github/pull_request_template.md` — the merge path a lane actually walks

The checklist is the only place the route baseline, the hub registry and the design law meet a
change before the merge. Skipping it is what `guards-not-in-the-merge-path.md` records.

## 5. Conventions in force today

- **Branches and PRs only.** No merging, no deploying, no force-push. Merging is the owner's side.
- **Say what you ran and what you did not.** A typecheck that died is `did-not-fit` with its peak
  and closure, not a pass. A route-access failure on a route that exists only on your branch is
  expected and says so. The PR template's first checkbox is this rule.
- **A migration is either absent or exactly named** in the PR body ("Migrations: none").
- **A conflict in a file you do not own stops the work** and gets reported, rather than resolved.
- **Do not weaken a test to pass it.** Assert the property the code owes — a refusal, an error
  code, a structure, a token — not the literal the code currently prints. A test written from the
  current output cannot catch the defect it was added for.
- **Docs are part of the change.** A command that no longer works, in a doc someone will follow,
  is worse than no doc: it costs the next person the hour it saved you. If you change a command,
  change the page that names it in the same PR.

## 6. Docs that no longer match the tree

Each entry says what the doc says, what the tree shows instead, and where that was checked. Four
are corrected in the same change that added this page. The two `AGENTS.md` entries are left as
they are, because they are written as owner rules and editing them is not a lane's decision.

- **`AGENTS.md` rule 17** says "ALL tests and builds run in CI/CD on GitHub… a green CI run is the
  only test gate". `ci.yml` has `on: push: branches: [main]` and `workflow_dispatch`, with no
  `pull_request` trigger, and `native-check.yml` the same, so no branch has a CI run to be green.
  The PR template's first checkbox says "There is no branch CI here" and asks for a scoped
  typecheck result instead.

  CI currently runs the typecheck job only, by the owner's instruction, until he resumes it. The
  flag is `LH_CI_TYPE_CHECK_ONLY` in `.github/workflows/ci.yml`, and setting it to false restores
  every job. Nothing below it is deleted: the other jobs are gated, not removed. Nobody on our side
  touches the workflow file or the flag.

  No workflow in this repo produces a check run for a pull request: `ci.yml` and `native-check.yml`
  fire on pushes to `main`, `native.yml` on `v*` tags, and `nightly.yml`, `promote.yml` and
  `readme-screenshots.yml` only on manual dispatch. So a pull request's checks list stays empty
  rather than pending.

- **`AGENTS.md` rule 15** says "Before merging any pull request, wait for all GitHub Actions CI
  checks to finish". With no `pull_request` trigger a PR has no checks to wait for; the first run
  over a merged head is `main`'s push run (`ci.yml`, `on:` block).
- **`CONTRIBUTING.md`** said "the CI runs exactly these" on every PR, and ended by calling the
  licence MIT. Corrected here: `LICENSE` is an all-rights-reserved notice, the manifests say
  `SEE LICENSE IN LICENSE`, and `DECISIONS.md` records the change under
  `2026-12-02 - Proprietary licence`.
- **`CONTRIBUTING.md`** said `apps/mcp` is "14 agent-accessible tools + resources", and **`README.md`**
  advertised 273 MCP tools in four places. Corrected here: `apps/mcp/src/tools/*` declares 274
  `tool()` entries across 33 files, every one of them registered by `apps/mcp/src/index.ts`, so the
  README was one behind and now says 274.

  ```bash
  grep -hoE '\btool\(' apps/mcp/src/tools/*.ts | wc -l   # 274
  ls apps/mcp/src/tools/*.ts | wc -l                       # 33
  ```

- **`docs/ci.md`** said the planner "reads the files a push or pull request changed". Corrected
  here: `ci.yml` has no pull-request trigger.
- **`docs/TEST_INFRA.md`** put the Playwright suite in a `ui-smoke` job. Corrected here: the jobs
  in `ci.yml` are `ui`, `ui-dev-share` and `ui-dev-a11y`.
- **`docs/TEST_INFRA.md`** lists the `tests/e2e/` layout as if it were the suite. The listing shows
  9 tier1 files, 4 tier2, 6 tier3 and 2 tier4; the directories hold 27, 8, 11 and 3.

  ```bash
  for d in tests/e2e/*/; do echo "$d $(find "$d" -name '*.test.ts' | wc -l)"; done
  ```

  The tiers and the harness description match the code; the file list is a sample.

- **`docs/known-red-baseline.md`** reads as a standing gate ("no new failures beyond this list").
  The list is one full run (2026-12-02, main `99533427c`, run 46782138836), and nothing
  re-measures it on a branch.
- **`README.md`** used to state "94 tables, 29 idempotent migrations". The rewrite that removed
  those figures was checked against the tree: `packages/db/src/schema.ts` declares 606 tables through
  the drizzle alias, and `packages/db/src/migrations/` holds 424 numbered files with the counter at 713. Neither figure has to be taken on trust, and the README now prints these commands beside its
  counts instead of a number with no way to check it:

  ```bash
  grep -cE '= table\(' packages/db/src/schema.ts                  # 606
  ls packages/db/src/migrations | grep -cE '^[0-9]{3}-.*\.ts$'    # 424
  ```

  The schema imports `sqliteTable as table`, so there is no `pgTable(` left in it to grep for.

- **`docs/README.md`** said the mega-run docs "landed on `feature/mega-run`". Corrected here: that
  branch is not on `origin`, and the docs are on `main`.
- **`docs/guards-not-in-the-merge-path.md`** leaves its fix open between "the PR template, a
  checklist, or a check in the merge gate". Checks now cover two of its three failures:
  `check:route-baseline`, `check:handler-reachability` and `check:route-handlers`, all in
  `npm run check`. The PR template names none of them, and not the design-law token test either.
