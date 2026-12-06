/**
 * The last measurement of the contributor docs, written down once.
 *
 * The ratchet compares against this record: a forbidden command taught again, or an allowed command
 * the guides stop naming, fails the check until it is fixed or the number is raised on purpose in a
 * diff someone reads. `unreachableDocs` is recorded but not enforced - it is the skipped rule, and the
 * reason and the follow-up that removes the skip are in `CONTRIBUTOR_SKIPPED`.
 *
 * The counts are a ceiling, not a promise. Two of them sit above zero for reasons that belong to the
 * guides rather than to this record: `forbiddenTaught` because CONTRIBUTING.md still teaches commands
 * the rule forbids, and `unreachableDocs` because the docs index does not yet link every top-level doc.
 * The docs lane owns both fixes, and until they land those numbers are ceilings the ratchet keeps from
 * growing. `unreachableDocs` is also the skipped rule: the reason and the follow-up that removes the
 * skip are in `CONTRIBUTOR_SKIPPED`. The numbers are the fields below and the output of
 * `npx tsx scripts/rebaseline-ratchets.ts --check`; a sentence here would go stale on the next landing,
 * which is exactly what this paragraph used to do.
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
