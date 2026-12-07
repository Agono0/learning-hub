# Gates that are red on main

## How to read this

**Nothing here says the app is broken.** What follows is the measured state of the repo's own gates,
one command at a time, with the gates this branch clears listed separately so the two states do not
get confused.

- **10 red rows** below are real findings in the tree that this branch does not touch.
- **1 row arrived red after this branch's base** (`check:component-mocks`), and is named rather than
  fixed here: #6649's branch fixes it.
- **1 drifted baseline** where the gate is right and the baseline is stale.
- **2 that could not run** for a missing `GITHUB_TOKEN` - not a pass.
- **3 rows are gates' own test suites**, last measured before this branch and not re-measured here.

Measured by running the checks on `main` at `0bd20f41e`, one command at a time, on a 2 GB lane box,
with `bun install --frozen-lockfile` in the tree. Read this before treating "gates clean" as a fact:
CI is not running these, so a lane's "clean" means "the gates I ran are clean".

Statuses are `pass`, `red` (the gate ran and found something), `drift` (the gate is right and its
baseline is stale - the fix is `--write-baseline`, not code), and `could-not-run` (the gate refused
because a tool or token was missing; that is not a pass).

## Red: real findings this branch does not fix

| gate | finding |
| --- | --- |
| `check:callers` | module-callers ratchet finding on `packages/db/src/repos/vault-versions.ts` |
| `check:i18n-dynamic-keys` | dynamic key sites, worst 11 each in `settings/sections/PracticeSection.tsx` and `search/LibrarySearch.tsx` |
| `check:key-routes` | a capability pair the baseline does not hold; a key route must name a capability |
| `check:perf` | eager prefetch findings across 5 files, worst `dashboard/AnalyticsGlimpseWidget.tsx` |
| `check:plural-args` | 104 plural arguments that cannot select a category; the baseline is behind the tree |
| `check:route-bytes` | 271 routes over their own budget, tree 3413 KB over the baseline, 12 routes whose recorded number exceeds the measurement |
| `check:land-ready` | 3 failures, two named: surface-manifest registration coverage for `src/components/admin`, and `key-route-policy.json` not matching the handlers |
| `check:component-mocks` | 1 finding not in the baseline: `apps/web/src/components/MetacognitiveJournalStudio.tsx`, stubbed by `tests/dom/journal-weekly-read-failure.test.tsx`. Landed after this branch's base; baselining it would hide a component nothing mounts, and #6649's branch already fixes it (a dead stub removed from `journal-weekly-read-failure.test.tsx`), so it is not this branch's to baseline |
| `check:a11y-labels:test` | its own suite exits 1 (not re-measured in this pass) |
| `check:key-routes:test` | its own suite exits 1 (not re-measured in this pass) |
| `check:anonymous-refusal` | a web test collection exits 1 (not re-measured in this pass) |

## Drift: the baseline is stale

| gate | finding |
| --- | --- |
| `check:baseline-quantity` | `scripts/route-bytes-baseline.json` records 262120039 bytes in its aggregate, and its rows add up to 257338441 |

`scripts/module-callers-baseline.json` is **not** on this list. It says 472 in
`scripts/baseline-quantities.json` with a note naming #6460 as the correction, and the gate agrees;
the 473 in circulation is the pre-change number.

## Could not run (not a pass)

| gate | why |
| --- | --- |
| `check:close-proof` | no `GITHUB_TOKEN`: exit 2, "COULD-NOT-RUN" |
| `check:migration-collisions` | no `GITHUB_TOKEN`: migration numbers in open PRs were not compared |

## Cleared by this branch

Eleven gates were red on `main` and are green with this branch applied, measured before and after in
the same tree. Two of them were red for a count larger than the first pass recorded, because that
pass read one file per gate rather than running the gate:

| gate | first count | real count | what it was |
| --- | --- | --- | --- |
| `check:a11y-labels` | 2 | **38** | `lang="en"` on elements that already carry an accessible name, across 30 files. The two named in the first pass were the two the pass happened to read. Seventeen of the 38 sit on English literal labels that are already baselined as `literal` debt, so the language tag is removed and that debt is left where it was |
| `check:plural-calls` | 1 | **32** | a formatted string where a plural needs a number. 31 were `String(x)`; the 32nd passed a pre-formatted signed value |
| `check:i18n-key-families` | 1 | **5 new, 1 gone** | five families a surface ships without. Two were real (a key family built into a variable before `t()`, so the subset generator drops it); **two were this gate's own text scan**: a doc comment in `PageWorkflow.tsx` that showed the old key shape, and the download filename `audit.${format}` in `WorkspaceAuditStudio.tsx`, whose `audit.` prefix reads as a catalog family. Fixed by rewording, not by editing the gate - the scan cannot tell prose from a template, so the next person who writes that shape in a comment will trip it too |
| `check:jsx-scope` | 1 | 1 | real breakage: `PdfReader.tsx:823` called an undefined `setInkStrokes` after the ink read moved to `useReadResult`, so the ink pad's count and the layer panel never followed the pad |
| `check:direction` | 29 in 16 | 29 in 16 | two physical utilities fixed, and the baseline was **not** raised: 27 in 14, the same allowance |
| `check:core-barrel-imports` | 1 | 1 | one bare `@learning-hub/core` import, split onto the three subpaths its symbols live on |
| `check:motion` | 1 | 1 | `OneClockDial.tsx` imported `framer-motion` directly; it now uses `@/motion`, which re-exports `animate` and `useMotionValue` |
| `check:arabic` | 1 | 1 | a `1` written into `taskspanels.repeat-err-interval`; the bounds are now `{min}`/`{max}` from the dialog's own constants |
| `check:percent-signs` | 1 key | 1 key | the sign in `settings.appearance.arabicFace.previewLabel` was typed into both catalogs; the call site now passes `formatAppPercent(1.5)` |
| `check:lane-registrations` | 1 | 1 | the duplicate was the fixture string in `apps/web/tests/surface-lane-manifests.test.ts`, which registered a real tag with a bare `en`. The settings registration is deliberate and documented in that test's own allowed map, so the fixture now names the real lane module |
| `check:backfill-verification` | 2 | 2 | `750-intake-owner.ts` and `754-content-tenancy-expand.ts` now declare `verify()` |

Two baselines were refreshed because the tree is right and the baseline was stale, and neither was
refreshed to hide a finding:

- `check:component-mocks`: one stale entry removed (`settings/WebhookSubscriptionsPanel.tsx`), 14
  entries, 0 new.
- `check:baseline-quantity`: the registry counts in `scripts/baseline-quantities.json` follow the two
  baseline files this branch changes (component-mocks 15 -> 14, i18n-key-families 60 -> 59).

One number this branch leaves alone and states here so it is not discovered by the next person to
touch that gate: `scripts/aria-label-baseline.json` holds **96 entries that no longer match the
tree**. A stale entry is reported, never failed, so the gate stays green - but 96 of 207 is a
baseline that has drifted a long way from the code.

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
- **Three counts in the red table above were read from one file per gate, not from the gate.** Running
  the gates moved `check:a11y-labels` from 2 to 38, `check:plural-calls` from 1 to 32 and
  `check:i18n-key-families` from 1 to 5. The defects did not multiply overnight; the first pass
  sampled.

## `check:route-bytes`: the number may have been fiction

271 routes are over their own budget and the tree is 3413 KB over the baseline, but the clause worth
reading twice is this one: **12 routes record a number larger than the tree measures.** A recorded
budget above the measurement means the recorded number was not written by the measurement, so the
gate can pass while a real regression spends the difference. That is a gate whose evidence is partly
itself, and it needs its own decision rather than a baseline rewrite. Not fixed here.
