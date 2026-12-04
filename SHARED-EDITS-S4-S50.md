# SHARED-EDITS (S4-S50)

Registry: new lane pair `packages/core/src/i18n/catalogs/lanes/s4-s50.ts` (en) and `s4-s50.ar.ts` (ar, MSA).
The lane registry (`files.ts`, `en-lanes.ts`, `ar-lanes.ts`) is generated and NOT edited in this patch.
At merge run `node scripts/gen-lane-catalogs.mjs` and commit its output. Until then the 17 keys below
render as their key names. With the registry regenerated locally: `check-i18n-parity` ok (18015 keys,
en and ar identical), `check-i18n-keys-used` 11 keys used but not defined, 0 of them outside the baseline.

<<<<<<< HEAD
Keys (en and ar both present):

=======
Keys, 17, present in en and ar:

> > > > > > > fix(web): load failures name what failed in the reader's language

- s4.page.peer.title, s4.page.peer.subtitle (/peer-instruction h1)
- s4.page.pf.title, s4.page.pf.subtitle (/productive-failure h1)
- s4.failure.retry (retry button in LocalizedLoadFailure)
- s4.failure.what.levelStreak, .quests, .goals, .achievements, .commitments, .season (/motivation)
- s4.failure.what.physio (/physiology)
- s4.failure.what.telemetry (/difficulty)
- s4.failure.what.commentInbox, .orphans (/comments inbox and orphan review)
- s4.difficulty.offlineTitle, s4.difficulty.offlineBody (/difficulty, offline-paused panel)

Load-failure sentences come from `localizedFailureText('load', err, what, t)` in
`apps/web/src/lib/localized-failure.ts` (added on the section-4 tip by S43), so the sentence itself is
Arabic on `ar`; the `s4.failure.what.*` values are only the "what did not load" fragment it slots in.
`LocalizedLoadFailure` (`apps/web/src/components/LocalizedLoadFailure.tsx`) wraps it in a danger callout
plus a retry button when the error classification says a retry can help.

/difficulty reuses existing `s4l.difficulty.errBody` and `s4l.difficulty.reading` from s4-ar-leftovers.

No baseline edits. `copy-literal-baseline.json` unchanged: `node scripts/check-copy-literals.mjs --base
origin/feat/section-4-design` reports no new literals. `apps/web/tests/difficulty-audit-page.test.ts`
now imports `s4l.difficulty.title` and `s4l.difficulty.evidenceTitle` from the s4-ar-leftovers lane
instead of retyping them, and asserts the failure state through `data-testid="localized-load-failure"`.

Harness: `apps/web/render-preview/sweep/stub-transport-failing.ts` (every read throws a 503 HubApiError,
full stub re-exported) plus `--fail` in `sweep.cjs`, so the failure states can be rendered; documented
in `render-preview/sweep/RUN.md`. Dev-only tooling, not shipped.
