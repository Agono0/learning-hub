# CI

CI tests the code. It never builds the Windows or Android apps and never
publishes anything. Releases are built only when someone asks for one.

**It runs on a push to `main` and on manual dispatch, and on nothing else.** `ci.yml` has no
`pull_request` trigger, so a pull request gets no CI at all: a head is unverified until it is on
`main`, and `main`'s run after the merge is the first one that measures it. That is a recorded
decision (`decisions/DECISIONS.md`, `2026-12-02 - CI runs on main only`), not an accident, and
adding a trigger is a change of that decision rather than a detail of this page. What a lane runs
on its own branch, and how to report it, is in [`working-on-this-repo.md`](working-on-this-repo.md).

## What runs when

`ci.yml` starts with a `changes` job. It runs `scripts/ci-changes.mjs`, which
reads the files the push changed and turns them into a list of jobs. The rules are unit-tested in `scripts/ci-changes.test.mjs` (the `changes`
job runs that test first).

| Change                                                     | What runs                                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| Docs only (`docs/**`, `*.md`)                              | Nothing. Commitlint on PRs. The gate passes.                            |
| Native shell only (`apps/native`)                          | Static checks on the changed files, native bundle check on PRs          |
| One workspace                                              | That workspace and the ones that depend on it, `vitest --changed`       |
| Web app code, or core/db/ai-adapters (web depends on them) | Production build, 4 Playwright shards, dev share job, production checks |
| New or changed Playwright spec only                        | Production build and only those specs, in one shard                     |
| Lockfile, root config, `ci.yml`, the planner, no base      | Everything                                                              |

`packages/core/tests/architecture.test.ts` scans the source tree (it does not import it), so `vitest --changed` never selects it. The unit job therefore runs it explicitly whenever `@learning-hub/core` is in the changed set, so a runtime import cycle cannot slip past an affected-only run.

Accessibility fixture specs (`accessibility-controls`, `accessibility-overlays`) run in
their own development-mode job, `Accessibility fixtures (dev mode)`, because their
`/dev/accessibility-*` routes return 404 in the production bundle the shards serve.
The planner turns that job on (`a11y_dev`) for a full run, for a change to either
spec, to web UI code (`src/ui`, `src/components`, `src/lib`, the fixture routes) or
to the Playwright config, and only when the spec files exist. Production shards
ignore these two specs and run `accessibility-fixture-production.spec.ts`, which
asserts the routes are absent. The shard jobs call `npm run test:ui --workspace
@learning-hub/web -- ...` so `--shard` and spec filters reach Playwright.

Rules that keep it safe:

- A workspace change also runs every workspace that depends on it
  (computed from each `package.json`).
- The CLI, MCP and server are spawned by the e2e suite, not imported, so a change
  there runs the whole e2e suite.
- An unknown file at the repo root counts as a global change and runs everything.
- A missing or unusable diff base runs everything.

## Checks that hold the docs and the suite to their word

The `static` job also runs these checks that are cheap and catch drift:

- `check:spec` and `scripts/spec-status-census.mjs` were retired with `docs/product-spec`
  (`97ddee9`, `63384cfee`): the folder's record is `docs/spec-inventory.md`, and a gate over zero
  folders passed over nothing.
- Four gates that read the same folder were retired with it in `97ddee9` and replaced by nothing:
  `check:spec-13-manifest` (with `scripts/spec-13-manifest.py` and its coverage test),
  `packages/core/tests/spec-registry-ratchet.test.ts`,
  `packages/core/tests/spec-honesty-ratchet.test.ts` and
  `apps/web/tests/spec-test-map.test.ts`. Each is deleted, not skipped, so a reader looking for a
  gate over the spec tree finds this line rather than a green check that read nothing. The two
  baselines those ratchets wrote stay as records, and `scripts/baseline-quantities.json` says of
  each that nothing re-measures it.
- `npm run check:tests` (`scripts/check-test-hygiene.mjs`): a quarantined test has
  an owner, a reason and a deadline that has not passed, and no fixture carries a
  real mail provider address. It also prints, without failing, the files that use
  the real clock or `Math.random`.
- `npm run check:tooling`: the unit tests for those scripts.

### When a baseline check is red, fix first and lower second

A baseline that allows more than the tree contains does not just fail to catch new defects: it
hides the ones already there, and it does it while looking healthy. On 2026-12-05 `check:direction`
printed "found 29 physical utilities now in 16 files; the baseline allows 137 in 59 files", which
reads as a check failing while being better than its own baseline. Under those totals one file was
over its allowance: `apps/web/src/components/cards/CardBrowser.tsx` had one physical utility where
the baseline allowed zero. Lowering the baseline to what the tree had would have silenced the only
finding the check exists to catch, and the red would have gone away without anything being fixed.

So the order is: find the real findings in the gap, fix them, then lower the baseline to what the
tree actually has. Never lower first. The same rule covers a generated fixture - regenerate it with
its generator, never by hand, and read what it says the tree gained before you regenerate.

## The static job reports every check

`static` runs nine checks in one job: typecheck, lint, prettier, the
`check:members` list, the migration numbers across open pull requests, the render
manifest, both route sweeps and the PR title.
Until 2026-12-05 they ran as an ordinary step sequence, so the first red stopped
the rest before they reported: one lint error on main hid prettier, the whole
members list and both route sweeps, and each fix only uncovered the next one.

Every check now runs even when an earlier one failed, and the job's last step
prints one verdict per check into the step summary. The job still fails if any
check failed; running the rest buys visibility, not a softer verdict. Two cases
are red rather than quiet: a check that could not run because the install failed
is reported `skipped`, never passed, and a run where no check ran at all fails
that step instead of reporting an empty success.

The migration check is the one that is not a property of the commit. Two pull
requests that each add `721-*.ts` are sound on their own; the collision exists
between branches, which is why `check:members` reports the whole queue on main
and the pull request step asks only whether this PR's number is taken. A number
claimed by drafts only is printed and passes, because a draft cannot merge and
`ready_for_review` re-runs the workflow; `--pr` fails for the PR it names
whatever its draft state.

## The gate

`gate` ("Typecheck, lint, test, e2e, build") always runs. A job the planner
skipped counts as passed. A failed or cancelled job, or a failed planner, fails
the gate. It is safe to make it the single required status check. Main has no
branch protection today, so nothing is required yet.

## A wall that stops a job must say why

`unit` carries a 30-minute wall. On 2026-12-05 every unit job on main ended `cancelled` at 30m15s
and not one of them concluded, because GitHub reports a job stopped by its own `timeout-minutes` as
`cancelled` - the same word a superseded run gets. Eight runs produced no verdict, and the red was
read as an infrastructure flake for hours.

The suite was not hung. The web leg completed 1,165 files in 15m37s with a largest gap of 14.7s
between two files, and was still going when the wall took it. The tree holds 4,231 test files,
1,538 of them in `apps/web`, so a wall is a finding about the size of the suite.

Each unit leg now runs under its own wall, set below the job's, and a leg that reaches it fails
with the number and the last test file it reached. The job's `timeout-minutes` stays as a backstop
that nothing should ever hit. A wall must arrive as a failure that names the size of the suite,
never as `cancelled`, which says nothing about whether the tests passed.

The wall is set from a measured shard, not chosen to be generous: `web` runs as three shards and
the number comes from the slowest shard's own clock. A wall with room to spare is a number that
hides the size of the suite instead of reporting it. The measurements are run `47539887661`, where
every leg finished and reported its own duration, and each wall is twice its leg's number rounded up.

## A skipped job is not evidence, except when the plan says why

A skipped job looks the same in the job list whatever the reason, so read the plan, never the job
name. There is one case where a skip means "not applicable" and it is checkable:

- **The plan's changed-file set is non-empty and contains no workspace file.** Then unit and DOM had
  nothing to run, and the skip is evidence. State it in the pull request body with the count: "Unit
  and DOM did not run: no workspace code changed, the plan resolved 1 file and none is a workspace
  file." The number is what makes it checkable; the sentence without it is a claim.
- **Zero resolved files means the skip is not evidence at all.** That is the shape of a run that
  resolved nothing, skipped every path-gated job and concluded success - the run that cost an
  evening on concurrency groups because it was read as the verdict for a merge. A plan that
  verified nothing must never become a merge criterion by the back door.
- **A skip caused by a failing dependency job, a cancellation or a timeout is not evidence.** The
  job did not decide not to run; it did not run.

## A green on an older base

A green run is a verdict for the commit it ran on. Using it at merge time for a newer base is
acceptable only when both hold, and both are stated in the pull request body rather than summarised
as "disjoint":

- every commit merged since the run is disjoint from the branch's changed files, and
- none of those commits touches `scripts/`, `.github/`, a baseline, `package.json` or a lockfile.

A change to the checks couples with everything, because it changes what a check reports. So the
file sets themselves go in the body - the files this branch changes, and the files merged since the
run - and a reader can compare them without trusting the word for it.

## A skipped job is not evidence, except when the plan says why

A skipped job looks the same in the job list whatever the reason, so read the plan, never the job
name. There is one case where a skip means "not applicable" and it is checkable:

- **The plan's changed-file set is non-empty and contains no workspace file.** Then unit and DOM had
  nothing to run, and the skip is evidence. State it in the pull request body with the count: "Unit
  and DOM did not run: no workspace code changed, the plan resolved 1 file and none is a workspace
  file." The number is what makes it checkable; the sentence without it is a claim.
- **Zero resolved files means the skip is not evidence at all.** That is the shape of a run that
  resolved nothing, skipped every path-gated job and concluded success - the run that cost an
  evening on concurrency groups because it was read as the verdict for a merge. A plan that
  verified nothing must never become a merge criterion by the back door.
- **A skip caused by a failing dependency job, a cancellation or a timeout is not evidence.** The
  job did not decide not to run; it did not run.

## A green on an older base

A green run is a verdict for the commit it ran on. Using it at merge time for a newer base is
acceptable only when both hold, and both are stated in the pull request body rather than summarised
as "disjoint":

- every commit merged since the run is disjoint from the branch's changed files, and
- none of those commits touches `scripts/`, `.github/`, a baseline, `package.json` or a lockfile.

A change to the checks couples with everything, because it changes what a check reports. So the
file sets themselves go in the body - the files this branch changes, and the files merged since the
run - and a reader can compare them without trusting the word for it.

## Prove a gate fails on the thing it exists to catch

A gate is proven by the artifact it actually produces: the job log, the step summary, the check's
own output. Not by a green run, and not by a reproduction of the artifact that someone typed by
hand. For every gate, write down the defect it exists to catch, then point at the run where it
caught that defect.

Three gates were green while blind on 2026-12-05, and a fourth green would have authorised a merge
while verifying nothing. Each was found by reading the artifact rather than the verdict:

1. **The reporter kept a line by its shape and dropped the finding.** `check:members` reported
   eleven FAILs on main and named a finding for two, because the filter matched bun's own
   `error: script ... exited with code 1` wrapper first and discarded the line that said what was
   wrong. The nine silent findings had been in the output all along (#3348).
2. **The format gate parsed nothing.** Prettier colours the word `warn` when it writes to a
   terminal, so the log carries `[` ESC[33m `warn` ESC[39m `] apps/web/package.json`. The parser
   matched only the plain `[warn] ` shape, found no files, and printed `format: 1 file(s) clean`
   directly under a line saying a file was dirty (run 47527619135). Both paths were blind: the
   changed-files path on a pull request, and the `--all` path on a push, which would have called
   every tracked file clean while 128 were dirty (#3308).
3. **The Latin-only sweep counted 7 of a panel's 12 strings.** The sweep mounted each capture
   panel in Arabic and collected the Latin-only text nodes, but its filter wanted two Latin words in
   a text node. The scan-to-cards panel held twelve visible English strings and the sweep counted
   seven; the five it did not count were a single word or sat inside braces (`Deck`, `Page id`,
   `Make a card`, `Make a cloze`, `Not this one`). The panel was then fixed from the full list
   rather than from the sweep's seven (localization lane, 2026-12-05).
4. **A run that could not be a verdict cancelled the one that could.** A title edit to a pull
   request started its own CI run: the plan resolved to zero changed files, every path-gated job
   reported skipped, and the run concluded success. One second earlier that same title-edit run had
   taken the pull request's concurrency group and cancelled the code run for the same commit. The
   only green left on that pull request was the run that checked nothing, and it would have been
   read as the verdict for a merge. A run that cannot be a verdict must never cancel one that can:
   title edits now have a group of their own, and the plan job says "verified nothing" in the name
   a reader sees beside the green.

The pattern is the same in all four: the gate could not see what it was gating, or could not be a verdict, and the verdict
stayed green. So a gate's own test is a case that must fail, read back from the artifact; and a
gate that meets output it cannot parse must fail and say so, never report that there was nothing to
check. `scripts/format-check-changed.mjs` exits 2 when prettier reports issues and names no file it
can read, and `scripts/format-check-changed.test.mjs` pins the coloured line exactly as the log
produced it.

## Before you build it, find out whether it exists

Three lanes built something that already existed on 2026-12-05. The wasted work was the smaller
cost: a duplicate route, a duplicate component and a second set of lane keys are permanent. They get
maintained, translated and kept in sync for as long as the code lives, and nobody remembers why there
are two.

- **The review lane** built a duplicate heatmap: a component, a route, a card wrapper and six lane
  keys. `apps/web/src/components/analytics/ReviewHeatmap.tsx` had shipped on /analytics that morning
  in #2345, with the same three ranges (year, month, week) and the same route.
- **The reading lane** cut a patch against #2498 at `87aeadc75` and checked that it applied cleanly.
  It did. #2498 had been closed five hours earlier and superseded by #3209, which re-cuts the same
  design on main.
- **The localization lane** started to design a date formatter before finding `formatAppDate`,
  `formatAppTime`, `formatAppDateTime` and `useAppFormatters` in `apps/web/src/lib/format.ts`. They
  already resolve the active locale, the numeral preference and the Hijri calendar choice from the
  settings store, and most call sites still format dates by hand.

The check is three greps and it takes about a minute: the component or route by name, the string in
the catalogs, and the issue tracker for the feature. Before cutting a patch against a pull request
head, confirm the pull request is still open. A patch that applies perfectly to a dead branch is the
most convincing wrong thing there is.

This is a habit, not a gate. It is worth a minute before you start writing, not an hour of searching
before you are allowed to, and it should never become a check: a gate would only teach people to run
the grep and ignore the answer.

## Reading a failed job

A failed job's log is behind a redirect, and the obvious way to read it fails
with a `401`. The endpoint answers `302` with a `Location` on pre-signed blob
storage, and a client that follows the redirect automatically sends the
`Authorization` header along with it. The storage service reads that header,
the signature no longer matches, and the response is `401` even though the URL
is perfectly valid for a few minutes.

Fetch the redirect target first, then fetch that URL with no auth header:

```sh
# 1. Ask for the log without following the redirect, and keep the Location header.
curl -s -D - -o /dev/null \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  "https://api.github.com/repos/OWNER/REPO/actions/jobs/JOB_ID/logs" | grep -i '^location:'

# 2. Fetch the pre-signed URL exactly as given, with no Authorization header.
curl -s "<the location from step 1>" > job.log
```

The annotations endpoint is often enough on its own and needs no redirect: it
carries the failure message and the exit-code line for each annotation.

```sh
curl -s -H "Authorization: Bearer $GITHUB_TOKEN" \
  "https://api.github.com/repos/OWNER/REPO/check-runs/CHECK_RUN_ID/annotations"
```

### Two plumbing failures that look like a red head

Both have been seen on this repo, and neither is about the code.

1. **The planner fails and cancels everything downstream.** The log prints
   `Planner did not succeed: nothing can be trusted as skipped`, every upstream
   job shows `cancelled` in the RESULTS block, and the aggregate exits 1 having
   run nothing at all.
2. **The aggregate treats a cancelled input as not successful.** The log prints
   `Not successful: static` where the changes job succeeded and `static` was
   cancelled, so the gate reports a failure about a superseded sibling rather
   than about the code.

A conclusion count cannot tell either of these apart from a real failure, which
is why the log gets read before a head is called red.

Read the log before calling a failure unexplained. If the cause is plumbing
rather than code, say that in as many words; a failure attributed to the wrong
thing costs the next person the same hour.

## Push to main

Main runs the same path-aware tests against the commit before the push. It does
not build the apps and it does not trigger any release.

Every push gets a run of its own. A main run is the record of that commit, so it
is never cancelled and never replaces another push's run; the runs queue instead.
On 2026-12-05 between 13:26 and 15:15 EET main tested one commit and silently
discarded eight, because each merge replaced the one waiting behind the run in
progress. That is the failure this rule exists to prevent, and it is why the
group is keyed by the commit rather than by the ref.

## Releases

- `native.yml` (Windows installer, Android APKs): version tag `v*` or manual run.
- `nightly.yml` (signed manifest, patches, prerelease, channel pointer): manual run only.
  The old 02:30 UTC cron and the "every green CI on main" trigger were removed.
- `promote.yml` (move the beta or stable pointer): manual run only, unchanged.

## Caching

- npm: `setup-node` cache on every job.
- Playwright browsers: cached by Playwright version.
- Next.js build cache: PRs restore the cache main saved, only main saves. One
  entry per main build instead of one per PR commit, so the 10 GB repo cache
  stops evicting the Rust and Gradle caches.
- Rust: `native-check.yml` runs `cargo test --lib` on a push to main that touches `apps/native`,
  `packages`, the tauri scripts, `apps/web/next.config.ts` or the package files, and on manual
  dispatch. Path filtered, so a main push that touches none of those pays nothing.
- Gradle (`native.yml`): unchanged.

## Cost knobs

- `UI_SHARDS` in `scripts/ci-changes.mjs` sets the Playwright shard count for a full run.
- `concurrency` gives every push to main a group of its own, keyed by the commit it runs on, so no
  main run can cancel another and every merge gets a run. Until 2026-12-05 the group was the ref
  with `cancel-in-progress: false`, which reads as safe and is not: a group holds one running run
  and one waiting run, so while a long main run held the slot every merge behind it replaced the
  waiting one and was never tested. Main runs now queue, which is the correct cost - a completed
  run late beats a cancelled run never. Pull requests keep one group per ref with
  `cancel-in-progress`, and manual runs get their own group so a push cannot cancel them.
