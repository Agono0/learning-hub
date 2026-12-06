## Before every push

Run these from the repo root on the branch you are about to push. Fix what they report, or say in the PR which one you did not run and why.

Start with `git fetch origin main`. A stale `origin/main` makes the ranges below describe commits that are not yours, and the gate then reports them as yours.

1. **Identity, over the whole branch.** `npm run check:identity -- --range "$(git merge-base origin/main HEAD)..HEAD"`
2. **The tooling gate.** `npm run check:tooling` — it prints the files it checked and the floor it used, and the floor is a pass count, so a file that lost its tests fails here.
3. **Design laws.** `npm run test --workspace @learning-hub/web -- tests/design-laws.test.ts`
4. **Migration registration.** `npm run test --workspace @learning-hub/db -- tests/migration-registration.test.ts`
5. **The callers ratchet.** `npm run check:callers`
6. **Arabic catalog quality, when a catalog changed.** `npm run check:arabic`
7. **ESLint and Prettier on the files you changed.** `npx eslint <changed files>` and `npx prettier --check <changed files>`
8. **Commitlint over your commits.** `npx --no -- commitlint --from origin/main --to HEAD`

These are named here, and not left to the hooks, because hooks do not run in this environment: `GIT_CONFIG_PARAMETERS` sets `core.hookspath=/dev/null` at command-line level, and a clone where husky was never installed has no `core.hooksPath` at all. A gate that only lives in `.husky` runs nowhere here.

Two notes on running them, cut them if the section should be nothing but steps:

- A step that is already red on `main` is not yours to silence: name the step and the file in the PR and leave the check alone. `tests/design-laws.test.ts` fails on `origin/main` today (4 of 5 tests, ghost utility classes under `apps/web`), so expect that one.
- `commitlint --from origin/main --to HEAD` reads `main`'s own commits too if you have merged `main` in. Run it before you merge, or over the commits you wrote.

**Two of those results are temporary.** The design-laws line comes out when `fix/design-laws-green` merges: that branch is what turns the gate green, measured at 17 ghost and 8 red sites on 13a7b0d84 and 0 and 0 at 764bc85a1. The commitlint line is about T5 A's own commits, not about `main`. Delete both lines when their cause is gone, or the next lane learns to expect a failure that no longer exists.

## What a PR body carries

A body records three things: what was done, what was measured, and what is owed.

When it cites an instruction from the owner, it gives the substance, the time and the channel - "at
01:25:57 on 3 Dec, on WhatsApp, he said to run the typecheck only until the open PRs are done" - and
it never states the instruction as bare authority. A body outlives the thread it was written in, and
the next reader cannot tell an agent's paraphrase from his own words: "the merge stop stands" reads as
a standing instruction from him to whoever opens the PR next, which is why #1785's sentence is the
example to avoid even though the stop was real. #1741 is the model - instruction in substance, its
time, its channel, and a sentence saying the English is ours.

The same rule covers a claim about the tree. A body that says "the step is in `docs/lanes.md`" is a
claim about a file, and a reader will check it, so name the branch and the commit when the file is not
on `main`. #1802 pointed at this file while it existed only on an unmerged branch.

# Lanes

Who holds what, on our side only. Filled by the unit T2 lane on 2026-12-03, from the branches
themselves: a row's file series is the set of paths its branch changes against its merge base with
`main` (13a7b0d84), not a claim from a body.

A row is a tag plus a half, never a bare tag. `T5 A` and `T5 B` are two rows; a bare `T5` is not a
row and cannot be evidence of ownership. Where we hold one half of a unit, the row says which half.
Where the other half is unclaimed or unknown, the row says that instead of leaving the tag bare.

Two rules, because tonight they cost four people twenty minutes each:

- A lane may not act on an ownership claim that is not in this file or in a body it can read. If a
  PR's ownership is unsettled here, the PR is **unplaced** and nobody changes its state.
- An empty owner cell means unrecorded, not unowned. Do not fill it from memory, from a PR author
  field, or from the commit identity: every PR and commit in this repository carries the same
  account, so neither identifies a lane.

A row marked **thin** is a row whose evidence is weaker than it looks: a branch named but not on the
remote, a series with no claim behind it, or a holder recorded from an assignment rather than from a
branch. A thin row that reads as solid is the same failure as a guessed row.

**A push is not done until `rev-parse HEAD` and `ls-remote` agree.** Name the ref as `HEAD:refs/heads/<branch>`, not the branch's own name: from a worktree that is on another branch, `git push <url> fix/x:fix/x` pushes the local `fix/x` ref and can report "Everything up-to-date" while the commit you just made sits unpushed. That is the second false-green in the push path tonight, after a sha reported as pushed when it was not.

## Gate shapes we have found

Eleven ways a check was green tonight while the thing it was supposed to protect was broken, ordered
by what each one cost. Every shape names the instance it came from; a shape with no instance is a
rumour.

1. **A gate whose scope excludes the failing thing.** `tsc -p apps/web/tsconfig.json` cannot finish on
   this box, and the partition gate covers package programs, so four type errors sat in
   `apps/web/src/components/AdminConsolePanel.tsx` behind a green check - three of them on main from
   #1655. The check ran, passed, and could never have seen the failure. The fix is not a louder gate;
   it is asking what files a gate's scope contains.
2. **A component with a passing test and no importer.** 178 symbols across 145 modules have tests and
   no production caller. `RecoveryKeyDialog` and `VaultAtRestPanel` are the vault's recovery and
   at-rest surfaces and nothing mounts them; `sendOrQueue` (`apps/web/src/lib/offline-writes.ts:45`)
   is the only enqueue path for the write queue and nothing calls it, while the settings page renders
   the queue. Green everywhere, unreachable to a person.
3. **A gate that only runs in a hook.** `lint-staged` and `commitlint` live in `.husky/`, hooks do not
   run here (`GIT_CONFIG_PARAMETERS` sets `core.hooksPath=/dev/null`) and CI is paused, so both run
   nowhere and every "checked" claim in a report tonight was about a check that never executed.
   What a lane does instead, because this one cannot be closed tonight: run the named steps under
   Before every push by hand and say in the body which ran and what they printed; check `rev-parse
HEAD` against `ls-remote` for the ref actually pushed; and state the scope a check was run at, so
   that a green names what it covered rather than what it hoped.
4. **A gate that runs and nobody reads.** `apps/web/tests/design-laws.test.ts` was red on
   `origin/main` at `13a7b0d84` (4 of 5 tests, ghost utility classes) and lanes stepped around it for
   hours. A red nobody owns is a green with extra steps.
5. **A gate that constructs its own input, or holds the copy it tests.** 779 test literals equal a
   live catalog string exactly, so they assert today's copy and cannot see a copy change; the
   ConfirmDialog dom test asserted the literal "Keep page", which is `designer.delete.cancel`. The
   new copy-literal gate caught that one in the branch that shipped it (#1808).
6. **A gate that cannot see a second implementation of a law.** The design gate checks for
   `window.confirm` and for hand-rolled dialogs; it could not see
   `apps/web/src/components/ui/use-confirm.tsx` and `src/ui/ConfirmDialog.tsx` being two confirm
   surfaces at once, and would not have seen them after the consolidation either.
7. **A comment that describes work which never happened.** The design gate's own comment listed three
   files as migrated onto ConfirmDialog when two were, and `DeletePageDialog` - named in a commit
   message among "converted dialogs" - has no importer on any ref. Nobody had to fail to read it; it
   was false in the place a reader goes to learn what is covered.
8. **A measurement that cannot express the value it measures.** `jq '.sideEffects // "none"'` returns
   "none" for a field that is explicitly `false`, because `//` treats false as absent - so the query
   reported the opposite of `packages/core/package.json` line 6, and looked like a measurement while
   doing it. Same property as the rest of this list: a confident answer instead of an error. Check a
   query against a value you know to be `false` before you quote its result.
9. **A cast that disables the check it appears to satisfy.** The token-surfaces render fixture omitted
   `modules` and `inProgress` and cast the object `as never`, so the compiler accepted a shape the view
   crashes on (`progress.modules.map`). The cast makes the fixture unverifiable and moves the failure to
   a render crash three layers away, in the component's name. `as any` and `as unknown as T` are the
   same shape. Type the literal with the real type instead: a renamed field then fails TS2353
   (`chore/render-specs` `c6fe8a45f`).

10. **An implementation of record that has never executed.** The weekly digest job had never run: two
    import-time breaks, and nothing else in the tree loads the modules they broke, so no other test
    could have noticed. It was reachable only from `digest.ts`, and its push leg never executed at all.
    A job named in a spec reads as working to any audit that greps for it. Run it once, and make that
    run something a later change cannot quietly skip.

11. **A test that bypasses the thing it appears to test.** #1706's dom test feeds the catalog maps
    straight into `createTranslator`, so it passes whether or not the lane file is registered - and
    registration is what makes the app show Arabic at all. `lanes/index.ts` and the `check:i18n` parity
    count are what cover that, not the test. A test that constructs its own input has proven the
    function, not the wiring: where a surface is reached only through a registry, an index or a loader,
    the test goes through that loader or it does not test the surface.

**Never repoint a branch.** Not with `--force`, not with `--force-with-lease`. If a branch is at the
wrong commit, create a new branch at the right one and open the PR from that: an abandoned ref costs
nothing and a rewritten one costs trust. The one repoint done tonight was authorised by the lead as
his own call on a feature branch, not by the owner, and it does not set a pattern.

Two mechanisms in the push path, both found tonight and both now rules above: a sha reported as
pushed when it was not, and a push reporting "Everything up-to-date" because the refspec named a
branch instead of `HEAD`. A push is done when `rev-parse HEAD` and `ls-remote` agree.

The general lesson is shape 1, because every other shape is a special case of it: **a gate should be
able to say which files it can see, and whether those include the ones most likely to break.** The
question that catches the rest: what would this gate do if the thing it protects were broken right
now? If the answer is anything but "go red", it is not protecting it.

## Rows we hold

| Row                      | Holder                                                    | Branch                               | File series it holds                                                                                                                                                                                                                                 | Strength                                                                                                                  |
| ------------------------ | --------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| T2 A                     | ours, this lane (arbiter/bookkeeper)                      | `feat/unit-t2`                       | collaboration and community: `apps/web/app/api/comments/orphans*`, `apps/web/app/comments`, collab status and notices, notifications payload and digest, and `packages/db/src/migrations/index.ts` as its single writer. 178 files against 13a7b0d84 | solid: branch on the remote, series measured                                                                              |
| T2 B                     | ours, the other T2 half                                   | `feat/unit-t2` (same branch as T2 A) | its commits land on the same branch, so its series is not separable from T2 A's by branch. Overlap inside the half is ours to keep apart, not the other side's                                                                                       | solid on the branch, **thin** on the series split: the two halves share one series and nothing in the tree separates them |
| T4 A                     | ours, half only: the `OfflineBanner` removal              | unrecorded                           | the assigned item is the `OfflineBanner` removal rebased onto `b326a0ac4`. No branch of ours carries it yet, so there is no series to measure                                                                                                        | **thin**: assignment, not a branch                                                                                        |
| C3 A                     | ours, half only: the single-act check once a page renders | unrecorded                           | the assigned item is the single-act check; no branch of ours carries it yet                                                                                                                                                                          | **thin**: assignment, not a branch                                                                                        |
| design laws (cross-unit) | ours                                                      | `fix/design-laws-green`              | the app-wide design gate and the token sweep: 16 files, all in `apps/web`                                                                                                                                                                            | solid: branch on the remote, series measured                                                                              |
| offline writes doc       | ours                                                      | `fix/offline-writes-doc`             | `docs/web-offline-and-performance.md` only                                                                                                                                                                                                           | solid                                                                                                                     |
| lane file                | ours                                                      | `docs/lanes`                         | `docs/lanes.md` only                                                                                                                                                                                                                                 | solid                                                                                                                     |
| JSX for the DOM suite    | ours                                                      | `fix/dom-jsx-automatic`              | `apps/web/vitest.dom.config.ts` only, one line                                                                                                                                                                                                       | solid                                                                                                                     |

## Rows we do not hold

Each row below is a half of a unit whose holder is not recorded here. They are not ours to act on,
and none of them may be treated as placed. Where the half is not even claimed, the row says so.

| Row                            | Holder                              | Branch                                             | File series                                                                                                                                                                                                                                                                                                                                                           | Strength                                                                                                                                                         |
| ------------------------------ | ----------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1 A                           | unrecorded                          | `feat/unit-t1`                                     | exam attempts and drills: `apps/web/app/api/exam-attempts/drill`, `.github/workflows`, `CONTRIBUTING.md` (299 files)                                                                                                                                                                                                                                                  | **thin**: branch exists, no claim names the half                                                                                                                 |
| T1 B                           | unrecorded                          | not named                                          | none                                                                                                                                                                                                                                                                                                                                                                  | **thin**: no branch and no claim                                                                                                                                 |
| T3 A / T3 B                    | unrecorded                          | `feat/unit-t3`                                     | boards, course certificates, capacity diagnostics (223 files)                                                                                                                                                                                                                                                                                                         | **thin**: one branch for the unit, halves not split                                                                                                              |
| T4 B                           | unrecorded                          | `feat/unit-t4`                                     | 159 files; `apps/web/app/api/admin/workspace/delete`, platform server routes, `README.md`                                                                                                                                                                                                                                                                             | **thin**: the branch exists but nothing records which half it is                                                                                                 |
| T5 A                           | ours                                | `feat/unit-t5` (PR #1787)                          | platform edges and diagnostics: `apps/web/src` (41 paths), `packages/core/src` (20), `apps/web/tests` (17), `packages/core/tests` (11), `apps/web/app` (7), plus `scripts/touch-targets-rules.ts`. 103 files against 13a7b0d84. The numerals surface is this half's, which is where the reachability-pill entry is recorded                                           | solid: branch on the remote, series measured, PR open                                                                                                            |
| T5 B                           | unheld as far as this file can tell | not named                                          | none                                                                                                                                                                                                                                                                                                                                                                  | **thin**: no branch and no claim names this half, so it reads as unheld rather than as covered by T5 A                                                           |
| T6 A / T6 B                    | unrecorded                          | `feat/unit-t6`                                     | admin flags and runtime (130 files)                                                                                                                                                                                                                                                                                                                                   | **thin**: one branch for the unit, halves not split                                                                                                              |
| T7 A / T7 B                    | unrecorded                          | `feat/unit-t7`                                     | bookmarks, quotes, scene (20 files)                                                                                                                                                                                                                                                                                                                                   | **thin**: one branch for the unit, halves not split                                                                                                              |
| C1 A / C1 B                    | unrecorded                          | `feat/unit-c1`                                     | capture and inbox (72 files)                                                                                                                                                                                                                                                                                                                                          | **thin**                                                                                                                                                         |
| C2 A / C2 B                    | unrecorded                          | `feat/unit-c2`                                     | reading and highlights (46 files)                                                                                                                                                                                                                                                                                                                                     | **thin**                                                                                                                                                         |
| C3 B                           | unrecorded                          | `feat/unit-c3`                                     | 69 files; pages, canvas and designer                                                                                                                                                                                                                                                                                                                                  | **thin**: the branch exists, nothing records which half it is                                                                                                    |
| C4 A / C4 B                    | unrecorded                          | `feat/unit-c4`                                     | focus screens (26 files)                                                                                                                                                                                                                                                                                                                                              | **thin**                                                                                                                                                         |
| C5 A / C5 B                    | unrecorded                          | `feat/unit-c5`                                     | billing (72 files)                                                                                                                                                                                                                                                                                                                                                    | **thin**                                                                                                                                                         |
| C6 A / C6 B                    | unrecorded                          | `feat/unit-c6`                                     | admin workspace delete, platform server diagnostics, form responses (56 files)                                                                                                                                                                                                                                                                                        | **thin**                                                                                                                                                         |
| C7 A / C7 B                    | unrecorded, claimed by neither side | `feat/unit-c7` (PR #1789)                          | online library: `apps/web/app/api/online/{insights,library,status,themes,usage}`, 73 files against 13a7b0d84. Four paths are shared with `feat/unit-t2` - `packages/db/src/migrations/index.ts`, `packages/db/src/schema.ts`, `packages/db/src/repos/community-items.ts` and the l3 marketplace catalog - and all four are seams every lane touches, not C7 content   | **thin**: the tag is placeable because the branch is the unit branch, but no half is claimed on either side, so the holder is unrecorded and the unit is unowned |
| C8 A / C8 B                    | unrecorded                          | `feat/unit-c8`                                     | admin compliance, members, restore points (86 files)                                                                                                                                                                                                                                                                                                                  | **thin**                                                                                                                                                         |
| accessibility wiring (no unit) | fixed, unowned                      | `fix/live-announcer-wiring-assertion` (PR pending) | `apps/web/tests/live-announcer-wiring.test.ts` asserted `queueAnnouncement(queueRef.current, message, priority, Date.now())` while `apps/web/src/ui/LiveAnnouncer.tsx` calls it with `text`, so the test was red on main. The assertion now names the call the component makes (d2468629), nothing restored, nothing deleted. No lane's series claims `LiveAnnouncer` | solid: branch on the remote, file 3/3                                                                                                                            |
| lh-w16                         | UNPLACED                            | not named                                          | 51-file series, PRs untouched                                                                                                                                                                                                                                                                                                                                         | matches the other side's treatment: unclaimable, so unplaced                                                                                                     |

Branches outside the fifteen unit branches are not rows here, because nothing in this file can vouch
for them. A PR from one of those is unplaced until a row is added with the same evidence: the paths
its branch changes against its merge base.
