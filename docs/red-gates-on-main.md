# Gates that are red on main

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
| `check:a11y-labels:test` | its own suite exits 1 |
| `check:key-routes:test` | its own suite exits 1 |
| `check:anonymous-refusal` | a web test collection exits 1 |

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
