/**
 * The last measurement of the contributor docs, written down once.
 *
 * The ratchet compares against this record: a forbidden command taught again, or an allowed command
 * the guides stop naming, fails the check until it is fixed or the number is raised on purpose in a
 * diff someone reads. `unreachableDocs` is recorded but not enforced - it is the skipped rule, and the
 * reason and the follow-up that removes the skip are in `CONTRIBUTOR_SKIPPED`.
 *
 * `forbiddenTaught` is 4, not 0: CONTRIBUTING.md on main teaches `npm test`, `npm run test:e2e`,
 * `npm run build` and `npm run check` at lines 29, 30, 31 and 34. The rule is right and the guide is
 * wrong; the docs lane owns that fix, and until it lands this number is a ceiling rather than a
 * promise. `unreachableDocs` is 52 of 85 for the same reason, and it is the skipped rule.
 */
import type { ContributorAnalysis } from './contributor-docs'

export interface ContributorDocsBaseline {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: ContributorAnalysis['counts']
}

/** Measured on main at eae904ac6, after merging main into this branch. */
export const CONTRIBUTOR_DOCS_BASELINE: ContributorDocsBaseline = {
  measuredAt: '2026-12-06T03:21:19.260Z',
  commit: 'eae904ac67f1389194efb2b08d0337c2fb0f6b2a',
  counts: {
    gateStated: 1,
    forbiddenTaught: 1,
    allowedMissing: 0,
    topLevelDocs: 99,
    unreachableDocs: 64,
  },
}
