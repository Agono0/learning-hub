# Building and rendering this app on a small machine

Measured on 2026-12-03 on a 2 GB RAM / 1 CPU container with no swap and no root (so no swapfile).
Every number below is an `anon-rss` figure from the kernel's OOM killer in `dmesg`, not an estimate.

## The ceiling

A production build of `apps/web` needs about **1.72 GB of resident memory**, held for the whole
build (it reaches that within ~30 seconds and stays there). On a 2 GB box that leaves under 100 MB
free, so any other process on the machine kills it. The build itself was killed twice this way:

| attempt          | command                                              | outcome                                                             |
| ---------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| dev, Turbopack   | `next dev` (heap 3000 / 1200 / 700)                  | OOM-killed while compiling the first route, `anon-rss` 1,596,632 kB |
| dev, webpack     | `next dev --webpack --disable-source-maps`, heap 900 | `FATAL ERROR: Reached heap limit` at 889 MB, ~70 s in               |
| build, Turbopack | `next build`, heap 1400                              | killed at 20 min, `anon-rss` 1,716,996 kB                           |
| build, Turbopack | `next build`, heap 1200                              | killed at ~10 min, `anon-rss` 1,719,308 kB                          |

**A 4 GB box (or a build run somewhere else and the output copied in) is the practical requirement.**
This is not a flag that can be tuned down.

The ceiling is not only a typecheck floor. A running `next-server` sits at 1.5-1.7 GB on its own, so
no headless browser can start beside it and no route frame can be photographed on a box this size;
`next build` dies around 1.8 GB. The practical consequence is wider than the numbers below: here,
neither a route frame nor a production build can be produced at all.

## What one file actually costs

A single `apps/web` route file run through `scripts/project-partition-tsc.sh` reports `files=1` and
`program=2657`: the closure is 2657 files, 61% of the project's 4321 resolved files, at a 1633 MB
peak on this 1993 MB box. The cost is not the file. It is the whole-package index behind
`@learning-hub/db` and `@learning-hub/core` - importing either one from a route pulls the package's
entire exported surface into the program.

That is also why the numbers sit so close together. Independent runs on 2026-12-03 measured 1636 MB
for `apps/web/src/server/admin-console.ts` (program 2639), 1661-1673 MB for three admin route
handlers (program 2645-2646), and kills at 1691-1746 MB for five other changed files and for a
four-file group. Same closure, different entry point.

The fix is a bigger box, or declarations built elsewhere and cached: `tsc --emitDeclarationOnly`
once, then run against the emitted `.d.ts`. No tsconfig on this box gets a web file under 1.2 GB,
and no flag in this repository's build changes that.

The same closure sets the floor for the typecheck on a box of about 2 GB. On a 1993 MB box,
`scripts/typecheck-web.sh` kills every partition with exit 137 at a peak of about 1.70 GB, with
6 or 12 buckets alike, because the shared closure dominates the peak. The kill comes before any
diagnostic, so `error_lines=0` says nothing about the code. A lane on a box this size should
report `apps/web` as did-not-fit and not as clean.

### A live defect this run surfaces, not a ceiling fact

The same one-file run exits 1 on `packages/core/src/access/expiry-notice.ts(38,13)` with `TS18047`
(a possibly-null value used where a non-null one is required). That is a real type error in
`packages/core`, not a memory limit, and PR #1682 in the queue fixes it. Until it lands, any
partition that reaches the access module reports that error before a web file is compiled.

## Two things that look like fixes and are not

- **Raising or lowering `--max-old-space-size` does not help.** The build reaches the same ~1.72 GB
  with a 1200 MB cap as with a 1400 MB cap, and the dev server dies at the same point with a 700 MB
  cap. Most of the footprint is Turbopack's native side, not the V8 heap, so GC settings never reach it.
- **`--webpack` is not a fallback.** It dies on its own terms before memory matters:
  `UnhandledSchemeError: Reading from "node:dns" is not handled by plugins`, with the import trace
  `node:dns` -> `packages/core/src/node/pinned-fetch.ts` -> `src/server/pinned-fetch-node.ts`.
  The app is Turbopack-only.

## Running a server across shell calls

A backgrounded process started with a plain `cmd &` is killed when the shell call that started it
returns. Use `setsid` and give it its own log, then poll the log in later calls:

```sh
cd apps/web && NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS='--max-old-space-size=1400' \
  setsid bash -c 'npx next build > /tmp/build.log 2>&1; echo EXIT=$? >> /tmp/build.log' \
  </dev/null >/dev/null 2>&1 &
```

## What a render lane needs once it has a 4 GB box

1. `npm ci` at the repo root, then `npm run db:push` (creates `data/learning-hub.db`).
2. A real owner session through the repo's own pairing path, not a bypass:
   `LEARNING_HUB_DB=<abs path> npx tsx apps/web/tests/ui/setup/pair-owner.ts /tmp/owner.json`
   writes a Playwright `storageState` holding the `lh_session` cookie.
3. A page workspace, or `/api/workspaces` answers empty and the security panel sits on its skeleton:
   `POST /api/workspaces` with `{"action":"create","name":"Personal"}` and the session cookie
   (plus `Origin` and `Sec-Fetch-Site: same-origin`, which a cookie-authenticated write requires).
4. `next start` (a few hundred MB) and drive it with Playwright, `storageState: /tmp/owner.json`,
   seeding `language.locale` (JSON string), `lh-theme` and `lh-onboarding-dismissed` in
   `localStorage` before first paint.

## The typecheck floor on a 2 GB box

`scripts/typecheck-web.sh` cannot complete on a box with about 2 GB of RAM. Measured on a 1993 MB
box with the native TypeScript compiler (7.0.2): the default partitions (`bucket1`, `bucket6`) and a
twelve-partition run were each killed by the kernel (exit 137) at a peak of about 1.70 GB, before
any diagnostic was written (`error_lines=0`). The peak does not fall with fewer files per partition,
because each partition's program includes the same shared closure (most of `packages/core` and
`packages/db`), and that closure alone needs about 1.7 GB.

Consequence: on a box like this `packages/core` and `packages/db` can be typechecked, but `apps/web`
cannot be verified at all. A run there is reported as killed, with its peak, and never as a pass or
as coverage of the web app. On the CI runner the same partitions peak at 3,583-4,349 MB (see above).

## What this means for CI

CI runners have more memory, so this only bites local and agent-side verification. Any lane that
needs to look at a page should either run on a 4 GB machine or reuse a build produced elsewhere;
building on a 2 GB box will fail, and it will fail as a kill with no Next.js error in the log.

For the typecheck the numbers are different and were measured on the runner itself. The runner is
15,983 MB, and `tsc` through `node_modules/.bin` is the JavaScript compiler (6.0.3), which is what
died at a 6,144 MB heap with `Ineffective mark-compacts near heap limit`. Raising that number was
never going to work: the whole-project program needs more than the runner has. `apps/web` now runs
as six bounded partitions (`scripts/typecheck-web.sh`), each its own program: 894-895 files listed,
`program=` 7,615-8,803, 30-35 s wall, peak RSS 3,583-4,349 MB, coverage complete. The compiler the
partition script resolves there is the native one (7.0.2), so `--max-old-space-size` is inert on
those runs and the box, not a flag, is the bound.

## The barrel at the server boundary, measured (2026-12-07)

`apps/server/src/routes` had never been typechecked on a box like this: a program rooted at one
route file resolved 3,008 files and the native compiler was killed at 1,761 MB. The cause was the
package barrel, not the route. `packages/db/src/index.ts` re-exports every service, repo and table,
and `packages/core/src/index.ts` re-exports 73 namespaces, so one bare import buys the whole surface:
969 files under `packages/db` and 2,036 under `packages/core` in that program.

| program rooted at                                                                      | files | wall   | peak RSS | verdict                            |
| -------------------------------------------------------------------------------------- | ----- | ------ | -------- | ---------------------------------- |
| `apps/server/src/routes/review.ts`, imports on the barrel                              | 3,008 | 12.9 s | 1,761 MB | killed (SIGKILL), nothing verified |
| `apps/server/src/routes/review.ts`, imports on the modules                             | 1,195 | 8.0 s  | 1,102 MB | exit 0, 0 errors                   |
| `packages/db/src/client.ts` (the floor a route needing `db` pays)                      | 1,175 | 5.4 s  | 875 MB   | exit 0, 0 errors                   |
| `apps/server/src/routes/review.ts`, after `client.ts` stopped importing the migrations | 728   | 7.6 s  | 1,075 MB | exit 0, 0 errors                   |
| `packages/db/src/client.ts`, same change                                               | 708   | —      | —        | exit 0, 0 errors                   |

Every file under `apps/server/src` now imports the module that declares each name instead of the
barrel, and `scripts/check-server-barrel-imports.mjs` (in `check:members`) keeps it that way.
`client.ts` no longer imports the migration list either: the list registers itself when the package
entry point (or `@learning-hub/db/migrations`) is imported, and a client-only import that meets a
database needing work throws one sentence naming the fix instead of opening a schema-less database.
Both `apps/web` boot paths that can open a database register explicitly — `src/instrumentation-node.ts`
for the Node server, `src/hub/worker.ts` for the browser hub — and neither goes through `lib/db.ts`
for it, so the migrations stay out of the type closure of its 28 server-side importers.

**24 of the 25 files under `apps/server/src/routes` typecheck as their own program.** One does not,
and it is a named exception rather than a remaining cost:

- `index.ts` — the composition root. It imports every route module, so its closure is the union of
  every route's types by construction: 1,635 files before these changes, 1,169 after, and still
  killed at this box's ceiling. That shape cannot go below the union without splitting the router,
  which is a design change for a file that holds no logic. It is covered when the whole server is
  typechecked, not as a program of its own.
- `share-channels.ts` used to be the second one: 1,320 files, killed at 1,685 MB. With the 462
  migrations off the `client.ts` floor it is 853 files, 12.0 s, 1,664 MB, exit 0. The floor, not the
  route, was the whole problem.

The four `apps/web/tests/page-history-*.test.ts` files still cannot be typechecked, and the
measurement corrects the earlier diagnosis: their closure is 4,803 files and no file in it imports
the db or core barrel any more (the one literal match is a comment; the `@learning-hub/ai-adapters`
barrel, 39 files, remains and is not the problem). The accumulator is
`apps/web/src/hub/handlers-registry.ts` — 1,093 eager handler imports that make the worker bundle
self-contained — reached from the route under test, adding 1,114 files at depth 2. That is a
worker-bundling decision, not an import-specifier one.

## The schema aggregate, measured twice on one route (2026-12-07)

`packages/db/src/schema.ts` is the aggregate of 69 table modules. Every repo that queries a table
imports it as `../schema`, and on main `862de9882` that is **378 runtime imports** (2 more are
type-only, which a bundler elides, so the count is not inflated by types). The route boundary is
already flat - the db index, the repos index and the core index are in **0 of 1,395 route closures** -
so the aggregate is the next barrel-shaped candidate, and this is what it costs.

The route is `apps/web/app/api/habits/[id]/plan/route.ts`, chosen because its static closure is 773
modules, exactly the median of the 1,395 entries (p90 872, max 1,360, mean 744). Same box, same
instrument (`scripts/typecheck-closure.mjs`), nothing else running.

| program rooted at that route                           | files | wall  | peak RSS | verdict               |
| ------------------------------------------------------ | ----- | ----- | -------- | --------------------- |
| as it is on main                                       | 1,553 | 9.7 s | 1,571 MB | exit 0, 0 errors      |
| with `schema.ts` stubbed: same names, no table modules | -     | 1.9 s | 451 MB   | exit 1 on type errors |

**Delta: 1,120 MB, 71% of the baseline.** That is a ceiling, not an estimate, for three reasons, and
all three push it down: the stub replaces 624 value names and 332 type names with `any`, so it removes
the type work as well as the modules; the run ends on diagnostics rather than completing clean; and a
real per-repo narrowing keeps the declarations for the tables each repo uses.

**A single repo's narrowing recovers nothing.** `packages/db/src/repos/online.ts` was repointed from
`../schema` to `../schema/13-online-engagement-cloudflare-worker-m10` (the one module that declares
its four tables): the same program stays green at 9.3 s and **1,650 MB** against the 1,571 MB
baseline - no drop, and the 5% is noise. The cost is not "a repo imports the aggregate"; it is "the
aggregate is in the program", and it stays there as long as any repo in the route's closure imports
it. This is the all-or-nothing shape #5099 described for the core barrel: the bytes only move when
the last importer goes. So the work is 378 files or none, and the number to weigh against that work
is the 1,120 MB ceiling above, not an increment.

### Two instrument notes from taking these numbers

- The first census pass reported 17 route closures reaching the db index, a maximum closure of 2,640
  and a seam file to fix. All three were the parser reading a comment: `packages/core/src/node/ai-settings.ts`
  explains in prose why it no longer imports the bare barrel, and the prose quotes the specifier.
  Nothing in the tree changed between the two passes; only the reading of it did. Strip comments
  before parsing source, and treat a surprising result as a reason to check the instrument first.
- `scripts/typecheck-closure.mjs` printed `closure: 1 file(s)` where 1 was the number of inputs
  asked about, not the size of the program they pull. It now prints `inputs:` and `program:` as two
  lines: for the route above, `inputs: 1` and `program: 1553`.
