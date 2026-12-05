/**
 * Cards that repeat an earlier card in the same import (spec 17.70, IRS-001 rule 2).
 *
 * Every import makes a new deck and nothing checks for duplicates, so importing the same file twice
 * gives two decks of the same cards and a file that lists a card twice gives a deck that asks it twice.
 * Neither is wrong — an import should never quietly throw away a card the learner put in the file — but
 * the learner should be told, because a deck with silent duplicates is a review queue that wastes their
 * time and a count they cannot explain.
 *
 * The decision this module records: duplicates are KEPT and REPORTED, never skipped. Dropping them would
 * make the import's card count disagree with the file, and the file is the thing the learner can check.
 *
 * Two promises, matching `rejections.ts`:
 *
 *  - It never invents a duplicate. Two cards match only when their type, their content and their tags
 *    are identical after the canonical form below; a near match is not reported.
 *  - The cap is a fact, not a silent trim: `truncated` says the import had more repeats than the reports
 *    carried, so a summary says "and more" only when that is true.
 *
 * Positions are 1-based and count the cards that were IMPORTED, in import order, not the positions in the
 * file. Rejection reasons use file positions because the file is what the learner has to fix; a duplicate
 * is something they will find in the deck, so it is named by where it sits in the deck.
 */

/** The most duplicate reports one import response carries, for the same reason as rejection reasons. */
export const MAX_DUPLICATE_REPORTS = 20

/** One repeated card: where the later copy is, and where the first one is. */
export interface DuplicateReport {
  /** 1-based position of the later copy among the imported cards. */
  index: number
  /** 1-based position of the first card with the same content. */
  firstIndex: number
}

export interface DuplicateReportResult {
  reports: DuplicateReport[]
  /** True when the import had more repeats than the reports carried. */
  truncated: boolean
  /** How many imported cards repeated an earlier one, whether or not they fitted. */
  total: number
}

/** The shape this module needs; both the route and the parsers already produce it. */
export interface ComparableCard {
  type: string
  content: unknown
  tags: readonly string[]
}

/**
 * A canonical string for one card: object keys sorted at every level, so two cards written with their
 * fields in a different order still match, and tags sorted, because tag order is not meaning.
 */
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
  return `{${entries.join(',')}}`
}

/** The identity of a card for duplicate purposes: its type, its canonical content and its sorted tags. */
export function cardFingerprint(card: ComparableCard): string {
  const tags = [...card.tags].sort()
  return `${card.type}\u0000${canonical(card.content)}\u0000${tags.join('\u0000')}`
}

/**
 * Find the imported cards that repeat an earlier one. `cards` is in import order and must already be the
 * cards that were accepted; a rejected card cannot be a duplicate of anything, because it never lands.
 */
export function findDuplicates(cards: readonly ComparableCard[]): DuplicateReportResult {
  const firstSeen = new Map<string, number>()
  const reports: DuplicateReport[] = []
  let total = 0
  for (const [position, card] of cards.entries()) {
    const index = position + 1
    const fingerprint = cardFingerprint(card)
    const first = firstSeen.get(fingerprint)
    if (first === undefined) {
      firstSeen.set(fingerprint, index)
      continue
    }
    total += 1
    if (reports.length < MAX_DUPLICATE_REPORTS) reports.push({ index, firstIndex: first })
  }
  return { reports, truncated: total > reports.length, total }
}

/** The one-line summary of an import's repeats, or null when there are none. */
export function describeDuplicates(result: DuplicateReportResult): string | null {
  if (result.total === 0) return null
  const first = result.reports[0]
  const head = `${result.total} ${result.total === 1 ? 'card repeats' : 'cards repeat'} an earlier card`
  if (!first) return head
  return `${head} (card ${first.index} repeats card ${first.firstIndex})`
}
