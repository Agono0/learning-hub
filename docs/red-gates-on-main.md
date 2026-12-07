# Gates that are red on main

## How to read this

**Nothing here says the app is broken.** The measured picture is a dozen small defects, two
bookkeeping drifts, and two gates that could not run:

- **21 red rows below**, of which 18 are real findings in the tree and 3 are the gates' own test
  suites failing.
- **2 drifted baselines** where the gate is right and the baseline is stale.
- **2 that could not run** for a missing `GITHUB_TOKEN` - not a pass.

That is 25 rows, not the 22 this list started as. The first pass counted exit codes; characterising
them moved three rows (see "Corrections to my own first pass" at the end) and split drift out of red.
Anyone quoting a bare "22 red" is quoting the uncharacterised count.


Measured by running every check in the repo on `main`, one command at a time, on a 2 GB lane box.
Read this before treating "gates clean" as a fact: CI is not running these, so a lane's "clean" means
"the gates I ran are clean".

Statuses are `pass`, `red` (the gate ran and found something), `drift` (the gate is right and its
baseline is stale - the fix is `--write-baseline`, not code), and `could-not-run` (the gate refused
because a tool or token was missing; that is not a pass).

## Red: real findings

| gate | finding |
| --- | --- |
| `check:a11y-labels` | hardcoded `lang="en"` on elements that already have an accessible name: `apps/web/src/ui/LeitnerBox.tsx:117`, `apps/web/src/ui/MetacognitiveCalibrationLivePanel.tsx:76` |
| `check:arabic` | a `1` written into the sentence: `packages/core/src/i18n/catalogs/lanes/tasks-panels.ts` -> `taskspanels.repeat-err-interval` |
| `check:backfill-verification` | 2 migrations copy data with no `verify()`: `750-intake-owner.ts`, `754-content-tenancy-expand.ts` |
| `check:callers` | module-callers ratchet finding on `packages/db/src/repos/vault-versions.ts` |
| `check:core-barrel-imports` | 1 bare `@learning-hub/core` import: `apps/web/app/settings/text-display/page.tsx:28` |
| `check:direction` | 29 physical utilities in 16 files against a baseline of 27 in 14 |
| `check:i18n-dynamic-keys` | dynamic key sites, worst 11 each in `settings/sections/PracticeSection.tsx` and `search/LibrarySearch.tsx` |
| `check:i18n-key-families` | 1 new missing key family in `WorkspaceAuditStudio.tsx:240`, 1 baselined entry gone |
| `check:jsx-scope` | `apps/web/src/ui/PdfReader.tsx:823` calls `setInkStrokes` in the wrong scope |
| `check:key-routes` | a capability pair the baseline does not hold; a key route must name a capability |
| `check:lane-registrations` | duplicate tag `a16-capture-scan` between the lane catalog and the inline settings catalogs |
| `check:motion` | 1 new direct-motion import: `planner/OneClockDial.tsx` |
| `check:percent-signs` | `{percent, number}` inside `settings.appearance.arabicFace.previewLabel`, both catalogs |
| `check:perf` | eager prefetch findings across 5 files, worst `dashboard/AnalyticsGlimpseWidget.tsx` |
| `check:plural-args` | 104 plural arguments that cannot select a category; the baseline is behind the tree |
| `check:plural-calls` | `String(report.counts.fail)` where a plural needs a number: `themes/HarnessReport.tsx:56-57` |
| `check:route-bytes` | 271 routes over their own budget, tree 3413 KB over the baseline, 12 routes whose recorded number exceeds the measurement |
| `check:land-ready` | 3 failures, two named: surface-manifest registration coverage for `src/components/admin`, and `key-route-policy.json` not matching the handlers |
| `check:a11y-labels:test` | its own suite exits 1 at case 14, "this repository is green against its own baseline" - the suite asserts the tree is clean, and `check:a11y-labels` above shows it is not |
| `check:key-routes:test` | its own suite exits 1 at case 3, "a read on identity alone is not this ratchet question" |
| `check:anonymous-refusal` | `apps/web/tests/every-route-refuses-anonymous.test.ts` -> "has no route answering anonymous with anything but 401/403, or refusing without a principal": 1 failed, 3 passed |

## Drift: the baseline is stale

| gate | finding |
| --- | --- |
| `check:baseline-quantity` | `scripts/module-callers-baseline.json` says 473 modules, the file holds 472 |
| `check:component-mocks` | 14 findings, 0 new, 1 stale entry: `settings/WebhookSubscriptionsPanel.tsx` |

## Could not run (not a pass)

| gate | why |
| --- | --- |
| `check:close-proof` | no `GITHUB_TOKEN`: exit 2, "COULD-NOT-RUN" |
| `check:migration-collisions` | no `GITHUB_TOKEN`: migration numbers in open PRs were not compared |

## Why the coverage gap matters more than this list

Every file that resolves through the `@learning-hub/db` barrel is untypecheckable on a 2 GB box: the
closure program is SIGKILLed at the ceiling. That means `apps/server/src/routes/*` has never been
typechecked to completion, and two live defects were found that way rather than by any gate - a
`vaultEpoch` field written and read but never declared on `StoredVault`, and a `captions` field never
declared on `StoredAppearance`. Both were invisible to the compiler because nothing checks those files
to completion.

A closure line for a server route therefore reads "types unproven", never "clean". Do not convert one
into the other.

## Corrections to my own first pass

A list that drops its own mistakes teaches the next reader to trust the wrong numbers, so:

- **`check:identity` passes** on main (exit 0, `Abdelrhman Mohamed <100796146+Agono0@users.noreply.github.com>`).
  It appeared red in the first pass and is not.
- **Five `node-test:` rows were my instrument, not the repo.** The first driver ran
  `bun run node-test:scripts/<file>` where the right command is `node --test scripts/<file>`, so those
  five reported `Module not found`. They are unmeasured, not red, and were re-run correctly.
- **Sixty rows initially reported exit 127** (`bash: line 1: bun: command not found`) because the
  driver ran without `bun` on `PATH`. They are unmeasured in that pass, not green; re-running them
  with `PATH=/tmp/.bun/bin:$PATH` is what produced most of the findings above.

## `check:route-bytes`: the number may have been fiction

271 routes are over their own budget and the tree is 3413 KB over the baseline, but the clause worth
reading twice is this one: **12 routes record a number larger than the tree measures.** A recorded
budget above the measurement means the recorded number was not written by the measurement, so the
gate can pass while a real regression spends the difference. That is a gate whose evidence is partly
itself, and it needs its own decision rather than a baseline rewrite. Not fixed here.
