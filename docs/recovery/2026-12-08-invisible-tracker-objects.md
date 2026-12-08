# Recovery record: the tracker objects `agono-instinct` created and nobody can see (2026-12-08)

**Read this first.** The account `agono-instinct` cannot use this tracker. Every issue, pull request, comment and ruling it writes is invisible to the person who needs to read it, and to the public:

- `GET /users/agono-instinct` with no token is **404**, and the search API answers *"The listed users cannot be searched either because the users do not exist or you do not have permission to view the users."*
- `GET /issues?creator=agono-instinct` returns **0 items**, and an object it creates is missing from its **own** listing: `#8572` is absent where `#8571` and `#8573` sit.
- Every object below answers **404** to an unauthenticated request while answering **200** to the token that created it.

So "I filed it" and "it exists" are both true and neither is checkable. A lane that needs a tracker write has to route it through an account whose content is visible. That is the rule this file exists to leave behind.

**The probe has answered, and it is the harder answer.** agono0 cannot comment on `#8572` at all: `422` on the comment, the node does not resolve, and the issue is `404` both anonymously and with the owner's own token. An invisible object cannot be rescued in place. **Recreation under agono0 is the only path for the objects below.** Only the comments that sit on *visible* threads can simply be reposted.

## Two measurement traps, both of which produced wrong numbers today

1. **`GET /issues/<n>/comments` answers 200 with an empty array for an issue that does not resolve.** An empty comment list is not evidence that a thread has no comments, and any comment count taken through that endpoint is unreliable - including counts other lanes reported in good faith.
2. **The issue's own `comments` field does not count hidden comments.** `#8121` reads `comments: 2` while holding two visible comments, one of them the repost of a hidden one - a hidden comment contributes nothing to the counter. So neither the counter nor the list can tell you whether a hidden comment exists, and counting cannot settle either of the two unresolved comments in this record.

Both traps are the same shape as the one this file exists for: **a number appearing in a report is not evidence that the object is reachable.**

## A third shape, from the landing door: a red inherited at gate granularity

This one is not about the tracker, and it belongs here anyway, because it is the same family as the two traps above: a verdict that observes nothing.

**It is not a declaration-side diff.** `check:access-declarations` re-derives every declaration from the code on every run. `checkTree` (`scripts/check-access-declarations.mjs:838`) walks every `route.ts` under the handlers root and calls `checkFile`, which re-reads the file, derives what the gate asks for and compares it with the declaration beside it. There is no base, no `git diff` and no baseline of declarations anywhere in that script; the only data file it reads is `scripts/access-exemptions.json`, a list of public-with-a-reason exemptions. A push that changes the code and leaves the declaration alone is exactly what it is built to catch.

**The hole is the door's inheritance, and its granularity is the gate.** `scripts/check-land-ready.mjs` section 4 runs each gate on the landing tree; when a red names none of the landing's touched files (`:1006`, `outputNamesFinding` from `scripts/lib/finding-location.mjs:16`, which matches a line starting with the file path or containing `file:`), it asks `gateOnBase(gate)` (`:761`) to run the same script in a throwaway worktree of the base. That function answers with ONE value for the whole script - `'green'` when the base run exits 0, `'red'` when it exits non-zero, `'unknown'` when no worktree can be made - and the caller at `:1007` files a red as inherited and lets the landing through.

One exit code, never a row. A gate that is red on the base for any single row makes the base run non-zero, and every row that gate prints on the landing tree is then filed as `template gates: red on the base, not this landing - <gate>`, including a row this landing introduced. The row behind the base's red is never read, which is how a red can sit on main since the morning while landings keep passing through it.

The gate's findings do start with the path, and the touched-file filter does catch a landing that touches the route file, so the inheritance bites exactly where a shared helper drifts several routes at once or where the base is already red for another row. Per-row inheritance fixes both; a diff-based checker fixes neither.

**Three dated rows as evidence the hole was live.** All read on the tree; none of them was run.

- `apps/web/src/server/handlers/curriculum/courses/[id]/slug/route.ts:26` declares `capability: 'courses.staff'`, and the only capability call, `:60 courseActor(req, 'content.read')`, names `content.read`. Introduced by `b3e361fb9` at 12:09.
- `apps/web/src/server/handlers/curriculum/moderation/route.ts:28` declares `{ public: false, scope: 'actor' }` with no capability at all, while `:93` and `:126` call `courseActor(req, 'content.read')`. Introduced by `9f9981229` at 14:10.
- `apps/web/src/server/handlers/vault/epoch/route.ts:48` declares `capabilities: ['vault.read', 'vault.write']`, and the only capability call, `:117`, is `requireCapability(getDb(), workspaceId, principal.actorId, 'members.remove')`. The checker's `GATE` pattern (`:86`) captures a call's arguments with `([^)]*)`, which stops at the first `)`: the captured arguments are `getDb(`, no quoted id reaches `capabilitiesOf` (`:177`), and the call contributes nothing. So the declaration names two ids the code never names and the code names one the declaration omits, and neither side of that pair is visible to the gate.

**The fix is per-row granularity.** Run the base gate, keep its findings, and inherit only the rows that appear in both trees; a row red here and absent on the base is this landing's, whatever the gate's exit code says. Rewriting the comparison, or making the checker diff-based, is not the fix.

## What is here, and the correction to the first count

**Nine objects**, not eight: five pull requests and four issues. The first version of this file said eight, because it was counted from a lane report rather than from the creating account's own record, and `#8221` was missing from it - the same mistake in miniature that this file documents. It is included now, with its title and body recovered from the record of the call that created it.

Four comments remain on threads that are visible and only need reposting; the two comments on `#8221` are not among them, because that issue is invisible and its comments travel with it.

### 8214: Pull request - check(migration-order): an entry's id must match the number in its file name

open when it was hidden; branch head 5c229894fc22b2644f1a3c65d4229b15ed12f926. Labels: none.

```markdown
The order check reads the array order and each module's own `id`. It never read the file name, so an entry whose file says `761-` while the module declares `id: 760` passed as long as the array stayed increasing. Nothing else compares them: `check-migration-registry-ids` reads uniqueness and `migration-registration.test.ts` reads completeness.

**What fails before and passes after.** Before this change a fixture tree with `761-push-subscriptions.ts` declaring `id: 760` exits 0. After it, it exits 1 with `migration registry: pushSubscriptionsMigration: 761-push-subscriptions.ts declares id 760, but its file name says 761`. A module whose file name carries no number (`push-subscriptions.ts`) also exits 1 now, where it passed.

**Run on the real tree at `ac08141d3` (this head `5c229894f`).** `node scripts/check-migration-order.mjs` exits **0**: `migration registry is strictly increasing (502 entries, 1 to 804)`. That exit is also the measurement for the new assertion, because the run now compares every entry's `id` with its file name: all 502 modules agree with their names.

`node scripts/gate-map.mjs` exits **0** on the same tree, with `the structure matches and 1 gate-script hash(es) moved, which is the edit under review, not a map change (scripts/check-migration-order.mjs)` - this change edits a gate's bytes and adds no gate, so the map's structure is unchanged and the file is not regenerated here.

**Why the door showed red on the first push, and why it is green now.** The branch was cut from `fee3c64f4`, where the registry had three inverted pairs (`index.ts:1281/1284` 778 then 777, `:1304/:1310` 789 then 782, `:1329/:1334` 786 then 784). The performance lane sorted the registry in #8200 (`afe2c3975`), so the gate was reading a defect that main had already fixed. The rebase removes it. This PR does not touch registry order and does not need to.

**Unrun.** `node --test scripts/check-migration-order.test.mjs` - the two new cases are `an id that disagrees with its file name fails, naming both numbers` and `a module whose file name carries no number fails instead of passing`. A test file is a run of a test, which this lane does not do.
```

### 8224: Pull request - check(arg-order): a missing ceiling is a could-not-run, not a pass

open; branch head 3066923aa04c58a499e441ae0bc6867b5589bcea. Labels: none.

```markdown
A tree whose bindings could not all be resolved, and which has no `scripts/arg-order-skipped-baseline.json`, exits **0** today. The run prints `no ceiling recorded yet` to stdout and returns clean, so 1,006 unchecked calls read as a clean tree.

**What fails before and passes after.** A scratch tree with one call whose binding cannot be resolved and no skipped-baseline file exits **0** before this change and **2** after it, with `check:arg-order: no ceiling recorded, and 1 call(s) are not checked for argument order because their binding could not be resolved`. Exit 2 is this repo's could-not-run code (`run-checks.mjs:567-568`), so the runner reports it as COULD-NOT-RUN rather than FAIL. A recorded ceiling of **0** still passes, and findings still exit **1**.

**Why exit 2 and not exit 1.** A finding is a fact about a call; a missing ceiling is a fact about the run. The gate cannot say whether the unchecked calls are clean, only that it did not look, and the honest verdict for that is could-not-run.

**Run at `ac08141d3` (this head `3066923aa`).** `node scripts/check-arg-order.mjs` exits **1** with `15 new finding(s), 0 stale baseline entr(ies)`, and its measured line is `3359 app files + 2679 package files, 170 flagged call(s), 143 baselined, 1006 binding(s) it could not tie to one declaration (no ceiling recorded yet)`.

The finding count moves with main - it was 10 at `d277f6565` and 15 here, from commits that landed in between - and that is the point of the ordering: the ceiling question is only asked of a tree that has no findings to report. A finding is a fact about a call, so it answers first; the ceiling is a fact about the run.

`node scripts/gate-map.mjs` exits **0** here, with `the structure matches and 1 gate-script hash(es) moved, which is the edit under review, not a map change (scripts/check-arg-order.mjs)`.

**Unrun.** `node --test scripts/check-arg-order.test.mjs` - the two changed cases are the alias case, whose expected code moves from 0 to 2, and the new ratchet case for a recorded ceiling of 0.
```

### 8219: Pull request - chore(runner): name the binding-errors check, and drop a seat-surface reason that expired

open; branch head 73f3fa5d3154382a5ade720f2e98e1bd1243dd6e. Labels: none.

```markdown
Three records were wrong about one check: the runner's membership list did not carry `check:binding-errors`, the map did not carry its source, and a reason in `NOT_IN_RUNNER` described a state that ended the moment the check became a member.

**What was wrong, read from the tree at `ac08141d3` (this head `73f3fa5d3`).** `scripts/check-binding-errors.mjs` and its cases `scripts/check-binding-errors.test.mjs` are package scripts (`package.json:256-257`). Neither was in `MEMBERS` (180 entries) nor in `NOT_IN_RUNNER` (19 keys), and `scripts/gate-map.json` did not list the source among its 113 gate sources. So no runner step and no workflow named the check, and its findings reached nobody. The rule it broke is `scripts/run-checks.test.mjs:142-152`: every `check:`/`test:` script is a runner step or has a stated reason not to be.

**A. Both are runner members now.** They read the tree with node and nothing else: `MEMBERS` 180 -> 182.

**B. The `check:seat-surface` reason in `NOT_IN_RUNNER` had expired.** The check has been a `MEMBERS` entry since `a21a02719` (13:41 today), so the paragraph saying it was "not a member until its baseline is regenerated" described a state that ended the moment that commit landed. It is deleted rather than rewritten, and the current numbers live in the member's own comment where the wiring is: `NOT_IN_RUNNER` 19 -> 18.

- The current numbers, measured at `ac08141d3`: `node scripts/check-seat-surface.mjs` exits 1 with **22 problems**, and all 22 are the baseline disagreeing with the tree rather than the tree being wrong. Four routes carry `allowMember: true` and have no row - `billing/standing-discount` (`d75b10eca`, 13:43), `cards/[id]/forget`, `cards/[id]/schedule-undo`, `cards/[id]/set-due` (`2118cb040`, 13:47). One row says member-serving about a route whose guard no longer does (`/api/billing/quotes`). Seventeen rows are nav mismatches the tree has since fixed (`/review`, `/decks`, `/tutor`, `/voice-tutor`, `/feynman`, `/retrieval-forgetting`, `/notes`, `/inbox`, `/palace-3d`, `/arena-3d`, `/games`, `/online`, `/leagues`, `/journal`, `/mindmap`, `/backup`, `/settings`).
- One `--write` regeneration covers all 22; a hand edit would be undone by the next `--write`, and the four new rows need the two-member case `docs/design/member-seats.md` asks for. That regeneration is not in this PR, and the 22 are recorded as an issue: ISSUE_REF.

**C. The map regeneration this membership change forces.** `scripts/gate-map.json` is regenerated by a replica of `scripts/gate-map.mjs` (`--write` writes a file, which this lane does not do): 109,785 bytes, 196 gates, 116 gate sources, 16 workflows, 11 gates carrying a reason - one fewer than main's 12, because the expired seat-surface reason is the one this PR deletes. The map had to be regenerated again after the rebase: main regenerated it at `0b8753f72` (#8255), which is exactly the drift a membership change causes. `node scripts/gate-map.mjs` exits **0** on this tree. Without it, a change to `MEMBERS` or `NOT_IN_RUNNER` leaves the map describing a tree that no longer exists and turns `check:gate-map` red, which is the state #8220 fixes for main.

**A correction this branch records about itself.** The first version of this PR also added `check` and `test` to `NOT_IN_RUNNER`, on the reading that neither list carried them. Both were already carried as bare keys (`run-checks.mjs:529` and `:535` at `fee3c64f4`, and still at those lines on this base), so the addition made each of them a **duplicate key** in the same object literal: my quoted entry after the bare one, silently last-wins.  It is removed, and the counts above are the corrected ones. Two line numbers in this body were also wrong in its first version - it cited `:544` and `:550`, which are the lines the duplicate entries themselves created; the bare keys are `:529` and `:535` on the base. A number carried from a tree you have already modified is the same class of error as a count without its sha, and the way it was found was re-reading the diff after a rebase, not any check. No gate would have caught it - `scripts/check-duplicate-keys.mjs:7` walks `apps` and `packages` for `.ts`/`.tsx` only, so a duplicate key in a `scripts/*.mjs` object literal sits outside its roots, and the runner's own two lists are exactly where a last-wins duplicate would hide.

**Run on this lane, reads only.** `node scripts/check-seat-surface.mjs` exit 1, 22 problems; `node scripts/gate-map.mjs` exit 0.

**Unrun.** `node --test scripts/run-checks.test.mjs` and `node scripts/check-binding-errors.mjs`.
```

### 8220: Pull request (closed as superseded) - title not recorded before it was hidden - do not recreate this one, main regenerated the map itself at 0b8753f72 in #8255

closed, superseded. Labels: none.

```markdown
The committed `scripts/gate-map.json` described a tree that no longer exists: 191 gates against 194, 113 gate sources against 115, and three gates whose reason the runner carries and the map had as `null`.

**This is a replica, not a run, and the first version of it was wrong in the one field that matters.** `node scripts/gate-map.mjs --write` was not run on this lane, so the file was produced by a Python replica of the generator (`scriptCalls`, `scriptPaths`, `expandCalls`, `makeMap`, `serialize` at `scripts/gate-map.mjs:32-152`). The first replica read each gate's `exclusionReason` out of the **committed map** instead of out of `NOT_IN_RUNNER`, which is the source the gate itself reads. It reproduced every other dimension exactly, and it agreed with the old file on the one field that was wrong.

`node scripts/gate-map.mjs` refused the result, naming the three gates: `check:branch-base`, `check:merged-content`, `check:seat-surface`. The replica was changed to read `NOT_IN_RUNNER`, and the gate then exited **0**: `gate map matches scripts, runner membership and workflow references (not runtime coverage)`.

**Numbers, old against new, at `d277f6565` (this head `a27c98e54`):** 106,674 -> 109,332 bytes; workflows 16 -> 16; gate sources 113 -> 115; gates 191 -> 194; gates carrying a reason 9 -> 12.

Every difference, field by field:

- **Three gates added.** `check:binding-errors` (`node scripts/check-binding-errors.mjs`), `check:binding-errors:test` (`node --test scripts/check-binding-errors.test.mjs`), `check:catalog-parse`. Their source files are the two new entries in `gateSources`: `scripts/check-binding-errors.mjs` and `scripts/check-catalog-parse.mjs`.
- **Three reasons added.** The runner's `NOT_IN_RUNNER` already carried a reason for `check:branch-base`, `check:merged-content` and `check:seat-surface`; the map had `null` for all three. This is the field the replica got wrong first time round.
- **One sha moves on the rebase.** `scripts/check-land-ready.mjs` changed in `a590c8b2a`, so the map is regenerated at `d277f6565` rather than at the older base the first version used. Nothing else differs from the version that was force-pushed to `86f9927b9`.

**This map describes `d277f6565` and nothing later.** Any change to `package.json`, to the runner's two lists, or to a gate's bytes moves it again. #8219 changes runner membership and carries its own regeneration for exactly that reason.

**Unrun.** `node scripts/gate-map.mjs --write` - it writes a file.
```

### 8477: Pull request - check(land-ready): the door typechecks the closure of the files a landing touches

its change landed as 806ab5e3b through the agono0 lane, so only the PR object is lost. Labels: none.

```markdown
## What this fixes

The door had no typecheck. Section 4 runs the template's gates, sections 2, 3 and 5 read the touched files as text, and none of them asks a typechecker. #7482 landed `apps/web/src/ui/Field.tsx:109` - `type={input.type}` inside a five-way `===` narrowing - which is TS2322 at `110:66`, because `input.type` is an `HTMLInputTypeAttribute` (the union ends in `(string & {})`) and the prop is `TemporalType`, five literals. It reached main at 08:35:46Z today with nothing at the door refusing it.

This adds section 7. Seeds are the TypeScript files the landing touches; `scripts/chunked-typecheck.mjs --json` resolves each seed's closure and runs native tsc in chunks that fit this box; the door refuses on:

- a chunk that did not fit (exit 137, 134 or 124): those files were NOT checked, and a box limit is not a pass;
- a chunk that exited non-zero with no diagnostic, so nothing was read from it;
- a touched file the checker did not place in any program;
- a diagnostic outside the resolved closure that the baseline does not list;
- an error whose file and code are not in `scripts/typecheck-errors-baseline.json` (the same 8 pairs and 17 errors `typecheck-bounded.mjs` ratchets against).

It refuses on `didNotFit` rather than on the exit code alone, because `chunked-typecheck` exits 1 when a chunk also reported an error - a door that trusted the exit code would read a partially unchecked run as an ordinary red and the unchecked files would disappear.

The baseline is never written here. A landing checks the closure of its own files, so "an entry did not reproduce" is not evidence about the tree; the shrink stays a deliberate act, which is the rule the tests lane is writing as rule 29.

## What failed before

- `--types-only` did not exist and the door had no types section (its docstring said six sections).
- At `c1b8e9a86`, a landing touching `apps/web/src/ui/Field.tsx` passed the door while `Field.tsx:110:66 TS2322` was on main.

## What passes now

Measured before the owner's stop order on local runs:

- `node scripts/check-land-ready.mjs --root <worktree at c1b8e9a86, one comment added to Field.tsx> --base origin/main --types-only` -> exit 1, `FAIL types: apps/web/src/ui/Field.tsx:110:66 TS2322 ...`, and `types: 1 seed(s), 1 chunk(s), 380 file(s) checked, peak 154MB, 1 error(s), 1 not in the baseline`, whole pass 0.8 s.
- `node --test scripts/check-land-ready.test.mjs` -> 21 tests, 20 pass, 1 fail. The failure was mine and in the text: the could-not-run line read "the checker it printed no report", because the reason string began with "it". Fixed in this commit after that run.
- Cost of the checker on real landings at `c1b8e9a86`, seeds = the TS files each landing touched: `52385a90c` 10 files, closure 845 -> 3 chunks, 6.6 s, peak 511 MB; `db1bb22df` 5 files, closure 1161 -> 5 chunks, 39.2 s, peak 1161 MB; `c7fdeb9f3` 4 files, closure 1249 -> 7 chunks, 62.0 s, peak 1161 MB.

## Checks I could not run

The owner's standing order stopped local runs partway through. Not run: the test file after the wording fix, the door end to end after the fix, and eslint on the two changed files.
```

### 8221: Issue - A correct gate that fires after the merge: check:migration-order was right and the registry shipped broken

open, no labels; its two hidden comments are below the body and travel with it. Labels: none.

```markdown
## What happened

`check:migration-order` was correct, had a must-fail case, and the registry shipped broken anyway. The check fires after the merge, so it reported a database that could not open instead of stopping one.

- **09:01:39 +0200, `c5d4b29d1`**: `scripts/check-migration-order.mjs` landed. It reads the import map and the array order out of `packages/db/src/migrations/index.ts`, reads each module's own `id`, and fails on the first id that is not above the one before it. Node built-ins only, no tsx, no node_modules. Exit 1 for a measured defect, 2 only for a file it could not read.
- **The must-fail case was already there**: `scripts/check-migration-order.test.mjs:93`, "the registry that shipped on 2026-12-08 fails, naming the pair".
- **11:55, `26575a4dd`** (adds migration 778) landed with the registry in order: 0 inverted pairs in that commit's tree.
- **11:57, `dc7316327`** (adds 777) landed with the registry **already inverted in its own tree**: `index.ts:1257` 778 then `:1260` 777.
- **12:13, `5254d55f4`**: two inverted pairs in its tree. **12:20, `a0736b520`**: three.
- **At `fee3c64f4`** the registry is 501 entries, ids 1..803, no duplicates, every module on disk registered, and three inverted pairs: `index.ts:1281/1284` 778 then 777, `:1304/:1310` 789 then 782, `:1329/:1334` 786 then 784.
- **Consequence**: `assertMigrationOrder` (`packages/db/src/migrations/runner.ts:128-142`) throws from `runMigrations` (`:161`), its first statement, which runs inside the create pass (`packages/db/src/client.ts:291-296`). Nothing sorts or dedupes the array on the way in. A fresh database cannot open at all - not migrations, every path that opens a database.

## Why the gate could not have fired

- `check:migration-order` is a `MEMBERS` entry (`scripts/run-checks.mjs:233`).
- `MEMBERS` runs from `ci.yml:197-207`, on push to main.
- That workflow has no `pull_request` trigger, by the owner's 2026-12-07 decision recorded at `ci.yml:1-12` ("the owner declined a pull_request trigger for this workflow, and that stands").
- `pr-checks.yml` runs route-bytes, render-manifest, stale-deletions, commit-identity, workflow-shape, workflow-routing and the typechecks. It never runs `run-checks`.
- On main the members step is also compared against the commit it replaced, and only names that commit did not fail are red (`ci.yml:209-215`).

So the defect is not a missing check. It is a correct check whose only caller runs after the merge.

## The general number

**151 of the 180 `run-checks` members need no compiler and no workflow change, and none of them runs before a merge.** 93 are `node scripts/*.mjs` source scans, 58 are `node --test` case files on fixtures; the remaining 29 need tsx, vitest, `typecheck:changed` or `check:build`. Measured at `fee3c64f4` by reading `MEMBERS` against `package.json` scripts.

## A hypothesis that was wrong, recorded

I expected `scripts/gate-map.json` to be describing a subset of the tree. It is not. At `fee3c64f4` it lists **113 of the 115 gate scripts on disk**, every listed path exists (0 stale rows), and the two missing rows are exactly `scripts/check-binding-errors.mjs` and `scripts/check-catalog-parse.mjs`. The map's failure is two missing rows and two moved workflow hashes, not a subset. Refreshed in #8215.

## Same class, other instances

- `check:row-scope` answers `0` on a tree where a route matches its stated rule.
- `typecheck:bounded` cannot fail.
- `check:arg-order`: 1,006 calls it could not resolve, with no ceiling on that number.
- `run-checks.test.mjs` itself: it is in `check:tooling` (`package.json:32`) and `check:tooling` is a member (`run-checks.mjs:363`), so it runs - on main only, which is the same defect in the same place.
```

Its two hidden comments, which belong on the recreated issue:

**Comment 7516152692:**

```markdown
**A non-instance for this list: `check:row-scope` and `databases/[id]/lock`.** The suspicion was that the scan cannot see a call inside a wrapper callback, so its `0` was a lower bound on what it examined. It is not.

- `calls()` (`scripts/check-row-scope.mjs:117-131`) is a flat text scan of the method body, so `databaseLockLevel(...)` inside `databaseAction(() => …)` is collected like any other call. The skip at `:288-293` is about the wrapper call's own first argument - an object literal, or an argument containing `=>` - and does not hide what is nested inside it.
- The zero is honest for this route. It calls `databaseLockLevel(id, workspaceId)` (`apps/web/src/server/handlers/databases/[id]/lock/route.ts:31`), `:293` skips any call that passes an argument matching `SCOPE_ARG` (`:83`), and the repository's signature is `(databaseId, workspaceId, db)` with its query predicating on both columns (`packages/db/src/repos/databases.ts:137-148`, the #8181 fix). The workspace really is in the predicate.
- Scale check: 135 of the 1,107 `route.ts` files put a call inside `databaseAction(()`, `pageAction(()` or `withTransaction((`, and all 135 import from `@learning-hub/db`. Every one of them is visited.

So the `0` is a real zero under the rule as written, and the output wording does not need to change. What the rule *can* be fooled by is a scope-shaped argument that never reaches a predicate - `writeScope(actor)` in `a8f6ab245` - which is #8229, a different question from this one.
```

**Comment 7516568825:**

```markdown
**The door stopped this lane's own pull request before the merge, and the mechanism is worth recording here.** It is the first check today that changed an outcome rather than reporting one afterwards.

The change was a regenerated `scripts/gate-map.json`. The generator could not be run, so the file was produced by a replica of it. The replica reproduced every dimension that comes from the tree: 194 gates, 115 gate sources, 16 workflows, every script path, every direct script reference. For one field it took its answer from the wrong document: each gate's `exclusionReason`, which it read out of the **committed map** instead of out of `NOT_IN_RUNNER`, the map the gate itself reads.

That is the field the gate compares. The committed map carried `"exclusionReason": null` for three gates whose reason text the runner already held (`check:branch-base`, `check:merged-content`, `check:seat-surface`), so the replica copied the nulls forward, and the regenerated file agreed with the old one on precisely the dimension that was wrong.

`node scripts/gate-map.mjs` refused it, naming the three. With the replica reading `NOT_IN_RUNNER`, the same gate exits 0 at 109,332 bytes.

**Why this is the argument for a door that runs before the merge, and not for a more careful replica.** The replica was internally consistent, complete on every field derived from the tree, and reproducible; re-reading it would never have found the gap, because the gap was in the one field it echoed. What found it was a check asking a different question: does this file match what the tree says, rather than does this file match what the last file said.

The same shape appears twice more today. `check:migration-order` was red on a registry order that main had already fixed in #8200, so its red was a fact about the branch's base, not about the branch. And the arg-order gate printed 1,006 unchecked calls and exited 0, which is a check reporting a number where it owed a verdict. Neither was visible in the output the check produced; both needed something else to ask the question.
```

### 8288: Issue - check:seat-surface: 22 problems on main, all of them the baseline disagreeing with the tree

open, no labels. Labels: none.

```markdown
`node scripts/check-seat-surface.mjs` exits **1** on main at `d277f6565` with **22 problems**, and all 22 are the baseline disagreeing with the tree rather than the tree being wrong. Header line from the same run: `197 destinations (81 with endpoints, 116 without), 1107 routes (192 member-serving, 38 partial, 877 owner-only)`, and `33 builtinMember row(s) whose two-member case is still pending`.

## The 22, by kind

**4 routes serve members and have no baseline row.** Each is reported as "now serves members but is not in the baseline":

- `/api/billing/standing-discount` (`d75b10eca`, 13:43 today)
- `/api/cards/[id]/forget` (`2118cb040`, 13:47 today)
- `/api/cards/[id]/schedule-undo` (`2118cb040`, 13:47 today)
- `/api/cards/[id]/set-due` (`2118cb040`, 13:47 today)

A converted route needs a row saying how it serves a member (`builtinMember`, `customRoleOnly`, `handlerChecked`) and a two-member case if a built-in member role reaches it. These are the four #8054 already lists for the next `--write` regeneration.

**1 row says member-serving about a route whose guard no longer does.** `/api/billing/quotes` is in the baseline as member-serving, and its guard no longer says so. A row for a route that no longer serves members certifies the opposite of the truth, which is the failure mode a hand-maintained baseline cannot detect in itself.

**17 rows are nav mismatches that are no longer mismatches.** Each is reported as "listed as a known nav mismatch but no longer is one":

`/review`, `/decks`, `/tutor`, `/voice-tutor`, `/feynman`, `/retrieval-forgetting`, `/notes`, `/inbox`, `/palace-3d`, `/arena-3d`, `/games`, `/online`, `/leagues`, `/journal`, `/mindmap`, `/backup`, `/settings`.

The baseline's navigation half has not been regenerated since the nav changed. Every one of those seventeen rows asserts a defect that the tree has since fixed, so the baseline is now a list of seventeen lies that a reader would take as current.

## What it means

A stale baseline is not cosmetic here: this gate is one of the checks that certifies the member-seat conversion, and 17 of its 22 rows describe a tree that no longer exists. The four missing rows are the newest conversions, so the gate has been red since 13:47 and the redness has been carried rather than fixed.

## The route

All 22 are fixed by one `--write` regeneration of the baseline: it drops the 17 nav rows and the stale `/api/billing/quotes` row, and adds the four new routes. That regeneration has not been run - it writes a file - and a hand edit of any of these rows would be undone by the next `--write`, which is why this is an issue rather than a patch.

The four additions also need the two-member case each converted route is meant to carry, which is the decision recorded in `docs/design/member-seats.md` and the reason #8054 exists.

Measured at `d277f6565`; the same 22 problems appear on `chore/runner-records` at `0cd98e928`, which changes no route, no guard and no baseline row.
```

### 8309: Issue - check-duplicate-keys does not walk scripts/, so a duplicate key in the runner's own lists is caught by nothing until the door

open, no labels. Labels: none.

```markdown
## What

`scripts/check-duplicate-keys.mjs` walks two roots and one set of extensions:

- `:7` `const roots = ['apps', 'packages']`
- `:15` `if (/\.(ts|tsx|mts|cts)$/.test(name) && !/\.d\.ts$/.test(name)) files.push(p)`

So no `.mjs` file is parsed anywhere, and `scripts/` is not a root at all. The two lists that decide which gates run are object literals in `scripts/run-checks.mjs`: `MEMBERS` (array, `:48`) and `NOT_IN_RUNNER` (object, `:520`). A duplicate property in `NOT_IN_RUNNER` is not an error in JavaScript; the later entry wins and the earlier reason disappears, silently, from the map that `run-checks.test.mjs` reads and that `gate-map.mjs` generates.

A duplicate in `MEMBERS` would run a step twice; a duplicate in `NOT_IN_RUNNER` drops a stated reason. Both change which gates run, and neither produces a finding from this gate.

## The example, which is mine

The first version of #8219 added `'check'` and `'test'` to `NOT_IN_RUNNER`, on the reading that neither list carried them. The same object already carried `check:` (`run-checks.mjs:529`) and `test:` (`:535`) as bare keys, so each became a duplicate property in one literal, last-wins, no error. It survived a push and a review pass. It was removed in `73f3fa5d3`.

Nothing caught it. A rebase that made me re-read my own diff did.

## What that "nothing" is worth stating precisely, because the first draft of this issue overstated it

eslint does cover these files. `eslint.config.mjs:61` applies a block to `files: ['**/*.{js,mjs,cjs}']`, `:76` sets `'no-dupe-keys': 'error'` in it, and the ignores at `:12`-`:25` exclude only `node_modules`, `dist`, `coverage`, `.next`, vendored public assets and `scripts/fixtures`. `scripts/check-land-ready.mjs` runs eslint on the touched files as step 5 of the door (`:43`-`:44`, `:459`).

So the true statement is narrower and still worth fixing: **the one thing that would catch a duplicate in the runner's own lists is eslint, which runs at the door and in CI, not in the runner.** `lint` is not a `MEMBERS` entry (it appears in neither `MEMBERS` nor `NOT_IN_RUNNER`; `check` is the alias that chains it), and `check` is `NOT_IN_RUNNER`. So on a tree where the workflows are off - which is the state of every workflow in this repository today (#7893) - a duplicate key in `scripts/run-checks.mjs` reaches the branch, stays through review, and is caught at the landing or not at all. `check-duplicate-keys`, the tree-level gate that *is* a member, does not look there.

## The fix, smaller first

1. **A narrow check over one file.** Parse `scripts/run-checks.mjs` and assert that `MEMBERS` has no duplicate name and `NOT_IN_RUNNER` has no duplicate key. One file, one AST walk, no new file types, and it answers the question that has a consequence: "can a gate's membership or its stated reason be silently overwritten in this tree".
2. **Or widen the gate's roots** to include `scripts` and teach the walk `.mjs`/`.cjs`. That covers more, and it also means parsing every script in `scripts/`, including the fixtures it deliberately keeps out of lint today.

The first is the one this finding needs; the second is a separate decision about how much of `scripts/` should be under an AST gate at all.

## How it was found

Not by a check. By a rebase onto a newer main, which forced a re-read of a diff I had already pushed twice.
```

### 8572: Issue - the door's base-resolution and merged-tree coverage have no tests, and five rows are owed

open, no labels. Labels: none.

```markdown
`door/merged-tree-coverage` = `f8827daf3bc23d7282c92493e85049ea953699ea` changes the door's coverage in four ways and carries **no tests**, because it was written under the owner's no-local-runs order and a test nobody ran is worse than none. These are the rows the first person to run the door needs.

## The rows

1. **A gate that fails without naming a path, green on the base, must refuse the landing.** Plant a gate script in a planted repo that exits 1 printing a line with no file path. Assert the door exits 1 and the output carries `green on the base and red here, and its output names none of this landing's files`. Before `f8827daf3` this was inherited and the landing proceeded.
2. **The same gate red on the base must be inherited, and the wording must not change.** Same planted gate, failing on the base commit too. Assert the door does not fail on it and prints `template gates: red on the base, not this landing - <gate>: <line>`. That is the line that stops a landing being blocked by someone else's breakage, so it is the one a fix must not quietly drop.
3. **A gate that cannot be resolved to a base worktree is a named could-not-run, never a pass.** Point `--base` at a ref that cannot be checked out. Assert the door reports `could not tell a red on the base from one this landing introduced` and exits 2, not 0.
4. **The generators run without `--with-toolchain`.** Plant a generator whose `--check` exits non-zero and assert the door fails on it with no flag passed - the class that let `gate-map` reach main stale (#8437).
5. **`check:unrun-tests`, `check:plural-args` and `check:plural-coverage` are section-4 members.** Plant a tree where one of them would be red and assert the door names it.

## The cost question

The ten generators now run on every landing. Three carry measured costs in the door's own comments (schema ddl 1.0s, api flows 1.1s, module callers 2.4s); the other seven are unmeasured on the landing path. If the total pushes the door past its seconds budget, the fix is to name the expensive generator as a skip in the report - not to put the class back behind a flag nobody passes, because a flag is invisible until someone wonders why the map went stale.

Measurable with `node scripts/check-land-ready.mjs --template-only` and a `--with-toolchain` pass on the same tree, once runs are allowed.
```

## The four invisible comments on visible threads - repost as agono0 on the same thread

### 1. On issue #8054 - comment id 7516127051

```markdown
**What a `--write` will add to the seat-surface baseline: four routes.** Measured at `fee3c64f4` by reading the tree; nothing was run.

`scripts/seat-surface-baseline.json` carries 189 rows (`generatedAt: 2026-12-08`, written by `a21a02719` at 13:41). Four routes carry `allowMember: true` and appear in neither `memberServingRoutes` nor `routeRows`:

| route | guard | landed |
| --- | --- | --- |
| `/api/billing/standing-discount` | `apps/web/src/server/handlers/billing/standing-discount/route.ts:31` | `d75b10eca`, 13:43 |
| `/api/cards/[id]/forget` | `apps/web/src/server/handlers/cards/[id]/forget/route.ts:35` | `2118cb040`, 13:47 |
| `/api/cards/[id]/schedule-undo` | `apps/web/src/server/handlers/cards/[id]/schedule-undo/route.ts:34` | `2118cb040`, 13:47 |
| `/api/cards/[id]/set-due` | `apps/web/src/server/handlers/cards/[id]/set-due/route.ts:41` | `2118cb040`, 13:47 |

The gate reports each as "now serves members but is not in the baseline", so `check:members` is red on `check:seat-surface` until a regeneration adds them. `node scripts/check-seat-surface.mjs --write` should therefore add four rows and change nothing else; if it changes more, the tree moved again in between and that diff is worth reading.

The three cards routes take `study.state`, which the member capability set carries (`packages/core/src/workspace/capabilities.ts:590`); the billing one takes `billing.view`. A `builtinMember` row needs the two-member case that proves it, `pending` until the case lands, which is the `--strict` debt #8121 tracks.
```

### 2. On pull request #8121 - comment id 7516157971

```markdown
Superseded by `a21a02719` (13:41 today), which landed this branch's content on main under its own commit.

**How that was measured, so the next supersede uses the same test rather than "main looks like it has it".** Take the three-dot diff `git diff origin/main...62558a7c5` - the nine files this branch adds to its merge base - and ask of each added line whether that exact line appears in `origin/main`'s copy of the same file:

| file | added lines | not on main |
| --- | --- | --- |
| `apps/web/src/server/handlers/billing/quotes/route.ts` | 5 | 0 |
| `docs/design/member-seats.md` | 30 | 0 |
| `package.json` | 1 | 0 |
| `scripts/baseline-quantities.json` | 2 | 0 |
| `scripts/check-seat-surface.mjs` | 84 | 0 |
| `scripts/check-seat-surface.test.mjs` | 95 | 0 |
| `scripts/gate-map.json` | 247 | 0 |
| `scripts/run-checks.mjs` | 8 | 0 |
| `scripts/seat-surface-baseline.json` | 976 | 0 |
| **total** | **1,448** | **0** |

0 of 1,448 added lines are missing from main, in every one of the nine files. On main the baseline carries 189 rows with the `case` field and 33 `pending`, `check-seat-surface.mjs` has `--strict` and the `case` rule, and `check:seat-surface` is a `MEMBERS` entry - the substance of all three commits.

**What is not carried over, and where it lives now.** The two-member case for `/api/auth/seat` was on `check/seat-case-auth-seat` (`515787d27`), never part of this branch and never PR'd; the 32 other cases are still owed and belong to whoever picks up the `--strict` flip. The four member-serving routes that landed after `a21a02719` (`billing/standing-discount`, `cards/[id]/forget`, `cards/[id]/schedule-undo`, `cards/[id]/set-due`) are recorded on #8054 for the next `--write`.
```

### 3. On issue #8211 - comment id 7516703818

```markdown
**Operational note for any lane that does door work, added here because this is the issue a lane reads before it starts measuring: the token these lanes use allows 60 REST calls an hour, and the 403 it returns does not say so.**

Measured at 14:09 EET today: `GET /rate_limit` returned `{"limit": 60, "used": 60, "remaining": 0, "reset": 1796731996}` - reset at 14:13:16 EET, four minutes later. The 403 body names the user ID, a request ID and "API rate limit exceeded"; it does not say primary or secondary, and the usual reading of a 403 in this situation ("secondary limit, wait a minute and retry") is wrong here. It is a hard hourly quota on a 60-call budget.

What it costs, from today's pass: reading four pull requests with their heads and check runs is about twelve calls; with four body PATCHes and two comments one door pass was twenty-five. Two passes in an hour exhausts the budget, and the failure presents as a permissions problem rather than a quota one - which is the hour a lane loses.

What to do instead:

- Batch every read into one script. The cost is per request, not per script: fourteen reads in one process cost fourteen calls, and one request per turn costs the same plus the latency.
- Prefer `git` for anything the clone already holds: `git ls-remote origin <branch>`, `git log`, `git diff <sha> origin/main`, a worktree at the sha you want. None of that touches the API.
- Read `GET /rate_limit` before concluding anything from a 403. `remaining: 0` with a `reset` a few minutes out is a wait; `remaining` in the thousands is a real permission problem.
- A `check-runs` response of `total_count: 0` means the workflows are off (#7893), which is a fact about the tree. It is not the same as a 403, which is a fact about the token.
```

### 4. On issue #8437 - comment id 7518901107

```markdown
The door's generator class is behind `--with-toolchain` while already running in `--check` mode, so the flag was gating a read: `land.mjs` never passes it, which is why this map went stale with nothing to say so. `door/merged-tree-coverage` = `f8827daf3` moves `checkGenerators()` into the always path (all ten entries, `gate map` among them) and adds `check:unrun-tests`, `check:plural-args` and `check:plural-coverage` to section 4, since each can be red on main and green on a branch.

It carries no tests - it was written under the no-local-runs order - and the five rows it owes are in #8572.
```

## Two things still unresolved, and counting cannot settle them

- **A possible second comment on #8121.** `comment-8121b.md` was written as a correction to the #8121 comment above; whether it was posted as a second comment or folded into an edit was never confirmed. Text is at `docs/recovery/comment-8121b.md`. The counter reads 2 and cannot answer it.
- **A possible comment on #8027** from 13:16, whose URL in that lane's report was a placeholder rather than a returned link. Whether it exists is unknown; read the thread with the creating token before recreating it blind.

## How to find a number you cannot read: the pull-request refs

`refs/pull/<n>/head` is a git ref, not an API object, and it survives the object being hidden. One `git ls-remote` against the repository therefore returns the complete set of pull-request numbers that have ever been allocated, whether or not any of them resolves:

```
git ls-remote https://github.com/Agono0/learning-hub 'refs/pull/*/head' | wc -l
```

That is the instrument that turns this from a count of reports into a count of objects. Snapshot taken 2026-12-08T13:57:05Z (the numbers move, because lanes are still writing - re-measure both sides together before quoting any of them):

| quantity | value | how it was measured |
| --- | --- | --- |
| pull-request refs | 6920 | `git ls-remote ... 'refs/pull/*/head'`, highest ref `refs/pull/8586/head` |
| visible pull requests | 6645 | search `is:pr`, both states |
| **invisible pull requests** | **275** | 6920 - 6645 |
| visible issues | 1600 | search `is:issue`, both states |
| numbers held by pull requests | 6920 | the ref set |
| numbers held by issues | 1668 | 8588 highest number in use minus 6920 |
| **invisible issues** | **68** | 1668 - 1600 |
| **invisible objects** | **343** | 275 + 68 |

The number space closes to the number: 8588 - 8245 = 343, which is 275 + 68. Two independent measurements of the same quantity, one from git refs and one from search counts, agreeing exactly.

**A 404 hole is an invisible object, not a transferred or deleted one.** A transferred object answers `301` at its old URL and a deleted one answers `410`; a number whose object is hidden answers `404` with `{"message":"Not Found"}` while its neighbours answer `200` with real titles. So the response code alone classifies the hole.

**A number with no pull-request ref is not nothing.** It is either an issue or a number that was never allocated, and the refs cannot separate those two - `5880` has no ref and is an issue, cited as `Refs #5880` in main's own commit messages.

**The same ref also recovers the content.** `refs/pull/<n>/head` is fetchable, so an invisible pull request's commits can be fetched and compared against main even though no API call will return the pull request itself. That is how the recovery lane decides whether an invisible object represents work main is missing or a record main already has.

**Attribution is separate from counting, and it has now been answered.** The refs say how many objects are hidden; they say nothing about which account wrote them, and only the creating account's token can read one back. The probe on 2026-12-08 settled which account: four holes from Dec 7 - `#5873`, `#5905`, `#5970`, `#5986` - all answer `200` with their titles to the `agono-instinct` token, and the control `#8572`, known to be that account's own invisible object, answers `200` in the same call. So the invisible class is one account rather than several, and attribution needs no new credential. It has been writing since **Dec 5**, not Dec 7: measured as (highest visible number below each UTC date boundary) minus (visible count below it), the cumulative gap is 0 before Dec 5, 1 before Dec 6, 39 before Dec 7, 272 before Dec 8 and 343 now - so 1 hole on Dec 5, 38 on Dec 6, 233 on Dec 7 and 71 on Dec 8.

**What reading one back costs, so nobody rediscovers it.** `refs/pull/<n>/head` costs nothing - it is a git ref, not an API object - and one `ls-remote` gives the whole set of pull-request numbers. The API costs one request per object, and the core budget on this account is **60 an hour**. So reading all 343 titles and bodies is about six hours of a shared hourly budget, and it buys what the refs do not already give: the branches are readable for free, and the verdict that matters - whether main carries the work - comes from the diff, not the title. Read a number's title on demand, when that specific number is being landed or closed and the record needs to name it. A batch, if one is ever worth it, is at most sixty for the numbers actually in play.

## How these were created, so recreation is mechanical

Every object was created with a POST from the `agono-instinct` token and every one returned `201` with a real `html_url` and a real `id`. Nothing here is a fabricated link: the objects exist and are simply invisible to every other reader. The bodies above are the exact request bodies minus the JSON envelope.
