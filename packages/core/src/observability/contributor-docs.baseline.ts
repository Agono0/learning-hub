/**
 * The last measurement of the contributor docs, written down once.
 *
 * The ratchet compares against this record: a forbidden command taught again, or an allowed command
 * the guides stop naming, fails the check until it is fixed or the number is raised on purpose in a
 * diff someone reads. `unreachableDocs` is recorded but not enforced - it is the skipped rule, and the
 * reason and the follow-up that removes the skip are in `CONTRIBUTOR_SKIPPED`.
 *
 * `forbiddenTaught` is 1, not 0: README.md line 109 teaches `android:build`, which AGENTS.md rule 17
 * forbids locally. It was 4 when this baseline was recorded, when CONTRIBUTING.md also taught
 * `npm test`, `npm run test:e2e`, `npm run build` and `npm run check` at lines 29, 30, 31 and 34. The
 * guides were fixed since and those 3 entries were slack this growth-only ratchet cannot see. The rule
 * is right and the guide is still wrong, so the docs lane owns the last one, and until it lands this
 * number is a ceiling rather than a promise. `unreachableDocs` is 60 of 95 for the same reason, and it
 * is the skipped rule.
 */
import type { ContributorAnalysis } from './contributor-docs'

export interface ContributorDocsBaseline {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: ContributorAnalysis['counts']
}

/** Measured on main 13a7b0d84, after merging it into this branch. */
export const CONTRIBUTOR_DOCS_BASELINE: ContributorDocsBaseline = {
  measuredAt: '2026-12-03T04:25:00.000Z',
  commit: '13a7b0d84',
  counts: {
    gateStated: 1,
    forbiddenTaught: 1,
    allowedMissing: 0,
    topLevelDocs: 85,
    unreachableDocs: 52,
  },
}
