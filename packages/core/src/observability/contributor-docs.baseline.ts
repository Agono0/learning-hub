/**
 * The last measurement of the contributor docs, written down once.
 *
 * The ratchet compares against this record: a forbidden command taught again, or a top-level doc that
 * the index stops reaching, fails the check until it is fixed or the number is raised on purpose in a
 * diff someone reads. Both counts are zero today because the guide was fixed rather than ratcheted,
 * which is the point of writing them down: zero is a promise the next change has to keep.
 */
import type { ContributorAnalysis } from './contributor-docs'

export interface ContributorDocsBaseline {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: ContributorAnalysis['counts']
}

/** Measured 2026-12-02 at e083a9440, plus this change's edits to CONTRIBUTING.md and docs/README.md. */
export const CONTRIBUTOR_DOCS_BASELINE: ContributorDocsBaseline = {
  measuredAt: '2026-12-02T22:41:00.000Z',
  commit: 'e083a9440',
  counts: {
    gateStated: 1,
    forbiddenTaught: 0,
    allowedMissing: 0,
    topLevelDocs: 77,
    unreachableDocs: 0,
  },
}
