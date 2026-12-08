/**
 * Why an import dropped cards (spec 17.70, IRS-001 rule 8).
 *
 * Before this, `/api/import` said how many cards it rejected and never which ones or why, so a learner
 * with a broken export had no way to fix the file: the count was honest and useless. The rule is
 * bounded on purpose — the FIRST 20 reasons, in file order, never a full report — because the point is
 * to let someone spot the pattern ("every cloze is missing its answers") rather than to dump a thousand
 * identical lines into a response or a toast.
 *
 * Two promises this module keeps:
 *
 *  - It never invents a reason. Every string it returns comes from the validator's own errors; an
 *    unknown or empty error list becomes a stated `unknown` rather than a guess.
 *  - The cap is a fact about the response, not a silent trim: `truncated` says whether the file had more
 *    failures than the reasons returned, so the summary can say "and more" only when that is true.
 */

/** The most reasons one import response carries (IRS-001 rule 8). */
export const MAX_REJECTION_REASONS = 20

/** The longest one reason may be before it is shortened; a validator issue can carry a long path. */
export const MAX_REASON_CHARS = 200

/** One card the importer refused, named by its 1-based position in the file. */
export interface RejectionReason {
  /** 1-based position of the card in the file, so a reader can find it. */
  index: number
  /** The validator's own words, joined and shortened. Never empty, never invented. */
  reason: string
  /**
   * The issue codes behind this refusal, when the validator supplied them. A reader's catalog words
   * these; `reason` stays the English sentence for logs and for refusals that carry no code at all.
   */
  codes?: string[]
  /** The field path of the first issue that named one, so a coded sentence can point at the field. */
  path?: string
}

/** What the importer knows about one refused card before it is shaped for the response. */
export interface RejectedCardInput {
  /** 1-based position of the card in the file. */
  index: number
  /** The validator's errors for this card; empty when the validator gave none. */
  errors: readonly string[]
  /** The same errors keyed by code, when the caller has them; absent for refusals parsed elsewhere. */
  issues?: readonly { code?: string; path?: string }[]
}

export interface RejectionReport {
  reasons: RejectionReason[]
  /** True when the file had more refusals than the reasons carried. */
  truncated: boolean
  /** How many cards were refused in total, whether or not their reason fitted. */
  total: number
}

/** Join the validator's errors into one line, shortened, and never empty. */
export function reasonText(errors: readonly string[]): string {
  const clean = errors
    .filter((error): error is string => typeof error === 'string')
    .map((error) => error.replace(/\s+/g, ' ').trim())
    .filter((error) => error !== '')
  if (clean.length === 0) return 'unknown'
  const joined = clean.join('; ')
  return joined.length > MAX_REASON_CHARS ? `${joined.slice(0, MAX_REASON_CHARS - 1)}…` : joined
}

/**
 * Shape the first `limit` refusals for the response. Order is the file's order, so the first reason is
 * the first broken card a reader will find, and `truncated` tells the truth about the rest.
 */
export function collectRejections(
  rejected: readonly RejectedCardInput[],
  limit: number = MAX_REJECTION_REASONS,
): RejectionReport {
  const capped = Math.max(0, Math.min(MAX_REJECTION_REASONS, Math.floor(limit)))
  return {
    reasons: rejected.slice(0, capped).map((card) => {
      const issues = card.issues ?? []
      const codes = [
        ...new Set(
          issues
            .map((issue) => issue.code)
            .filter((code): code is string => typeof code === 'string' && code !== ''),
        ),
      ]
      const path = issues.find((issue) => typeof issue.path === 'string' && issue.path !== '')?.path
      return {
        index: card.index,
        reason: reasonText(card.errors),
        ...(codes.length > 0 ? { codes } : {}),
        ...(path ? { path } : {}),
      }
    }),
    truncated: rejected.length > capped,
    total: rejected.length,
  }
}

/**
 * One line for the summary, built only from what the report holds: how many cards were refused, and the
 * first reasons as `card 3: basic.front: Required`. It says "and N more" only when there are more, so a
 * summary never implies a full list it does not have.
 */
export function describeRejections(report: RejectionReport, show = 2): string | null {
  if (report.total === 0) return null
  const shown = report.reasons.slice(0, Math.max(0, show))
  if (shown.length === 0) return null
  const list = shown.map((entry) => `card ${entry.index}: ${entry.reason}`).join('; ')
  const more = report.total - shown.length
  return more > 0 ? `${list} (and ${more} more)` : list
}
