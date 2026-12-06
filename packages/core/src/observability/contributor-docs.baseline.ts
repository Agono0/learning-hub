/**
 * The last measurement of the contributor docs, written down once.
 *
 * The ratchet compares against this record: a forbidden command taught again, or an allowed command
 * the guides stop naming, fails the check until it is fixed or the number is raised on purpose in a
 * diff someone reads. `unreachableDocs` is recorded but not enforced - it is the skipped rule, and the
 * reason and the follow-up that removes the skip are in `CONTRIBUTOR_SKIPPED`.
 *
 * Every count below is a ceiling recorded at the commit named in `commit`. The ratchet fails when a
 * measurement rises above the record, so a number here is an allowance measured once, not a promise
 * about the tree. A count may be zero, and zero is a measurement: it does not claim that nothing is
 * taught or that every doc is linked, only that the measurement at that commit found none. The fields
 * below are the record and no sentence here restates them; the check re-measures the tree and compares,
 * so a stale count is caught by the run rather than described by prose that goes stale on the next
 * landing.
 */
import type { ContributorAnalysis } from './contributor-docs'

export interface ContributorDocsBaseline {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: ContributorAnalysis['counts']
}

/** Measured on this branch with the tip of main merged in; `commit` below names the exact commit. */
export const CONTRIBUTOR_DOCS_BASELINE: ContributorDocsBaseline = {
  measuredAt: '2026-12-06T03:35:14.065Z',
  commit: '43c0c3f248e436b72964b45a1d1b9392804b41d0',
  counts: {
    gateStated: 1,
    forbiddenTaught: 0,
    allowedMissing: 0,
    topLevelDocs: 99,
    unreachableDocs: 64,
  },
}
