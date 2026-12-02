/**
 * A review session whose queue is a saved search's current answer (spec 10.57, RQS-001 and RQS-002).
 *
 * The saved search itself is CBR-004 / QRY-001: a name and a query string, and nothing that can go
 * stale. This module is the other half of that promise. It never stores results, so the queue is
 * computed from the query at session start (RQS-002 rule 1) and a card edited between two sessions
 * joins or leaves the next one accordingly.
 *
 * The rules, and where each one is enforced:
 *
 *  - RQS-001 rule 1: the mode is decided before the session starts and travels on the session record,
 *    so every card screen can show it. There is no way to change it mid-session here.
 *  - RQS-001 rule 2: a counting session is an ordinary review whose queue came from the query. This
 *    module only orders ids; the grade still goes through the canonical review path, so the scheduler
 *    behaves exactly as if the cards had come up due.
 *  - RQS-001 rule 3: a practice session applies PRC-001 to the whole queue, which is why practice mode
 *    keeps the cards counting mode excludes: a suspended card can be practised but not graded as due.
 *  - RQS-001 rule 4: in counting mode a suspended, buried or retired card is left out and counted, and
 *    the count is part of the session so the screen can show it. Practice mode includes them.
 *  - RQS-001 rule 5: an empty answer refuses to start a session. `empty-result` and `all-excluded` are
 *    separate codes so the screen can offer the right next step: widen the search, or practise instead.
 *  - RQS-002 rule 2: the cap is stated, a learner may lower it for this one session, and raising it past
 *    the stated cap is refused with a reason rather than silently clamped.
 *  - RQS-002 rule 3: three stated orders and one stated default, because order is a study decision.
 *  - RQS-002 rules 4 and 5: a card already handled in this sitting never comes back, and the due queue
 *    and the search queue cannot double-serve the same card, because both consult the same done set.
 *
 * Pure module: no database, no clock, no randomness of its own (a shuffle takes the caller's `rng`), so
 * every rule above is testable without a database or a fake timer.
 */
/** Whether grades in this session write the real log (a review) or leave no trace (a practice). */
export type SearchSessionMode = 'count' | 'practice'

/** The three stated orders (RQS-002 rule 3). */
export type SearchSessionOrder = 'stale' | 'newest' | 'shuffled'

/** The stated cap: the most cards one search session serves unless the learner lowers it. */
export const SEARCH_SESSION_CAP = 50

/** The smallest useful session; below this the learner should widen the search instead. */
export const SEARCH_SESSION_MIN_CAP = 1

/** The stated default order: most stale first, because the point of a search session is usually catch-up. */
export const DEFAULT_SEARCH_SESSION_ORDER: SearchSessionOrder = 'stale'

/** A card row as the queue builder needs it. DB card rows satisfy this structurally. */
export interface SearchSessionCardRow {
  id: number
  due: string
  /** Reviews so far; `0` means never reviewed, which sorts first under the stale order. */
  reps?: number | null
  lastReview?: string | null
  createdAt?: string | null
  suspended?: boolean | null
  buryUntil?: string | null
  /** Supplied by the caller: the cards table has no retirement column (see `cards/practice`). */
  retired?: boolean | null
}

export type SearchSessionError =
  | 'empty-query'
  | 'empty-result'
  | 'all-excluded'
  | 'cap-too-high'
  | 'cap-too-low'
  | 'unknown-mode'
  | 'unknown-order'

/** How many cards of each excluded status counting mode left out (RQS-001 rule 4). */
export interface SearchSessionExcluded {
  total: number
  suspended: number
  buried: number
  retired: number
}

export interface SearchSession {
  /** The saved search's name, shown in the session header throughout (RQS-003 rule 1). */
  name: string
  /** The query that was run at start, kept so a later reader can see what produced the queue. */
  query: string
  mode: SearchSessionMode
  order: SearchSessionOrder
  /** The cap this session ran under; the screen states it (RQS-002 rule 2). */
  cap: number
  /** Card ids in serving order. The caller loads the cards. */
  queue: number[]
  /** Cards the query returned that this mode does not serve, counted for the screen. */
  excluded: SearchSessionExcluded
}

export type SearchSessionResult =
  { ok: true; session: SearchSession } | { ok: false; error: SearchSessionError }

const DAY_MS = 86_400_000

/** Buried wins over suspended, as in `cards/practice`: burying is the more specific state. */
function exclusionOf(
  card: SearchSessionCardRow,
  asOf: Date,
): keyof Omit<SearchSessionExcluded, 'total'> | null {
  if (card.retired) return 'retired'
  if (card.buryUntil && card.buryUntil > asOf.toISOString()) return 'buried'
  if (card.suspended) return 'suspended'
  return null
}

/** Stale order: never reviewed first, then longest since the last review, ties by id for stability. */
function staleKey(card: SearchSessionCardRow): string {
  return card.lastReview ?? '0000-01-01T00:00:00.000Z'
}

/**
 * Fisher-Yates over a copy, using the caller's `rng`. The caller owns randomness so the order test can
 * be deterministic; the default is `Math.random` for the route, which has no reason to pin it.
 */
function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const swap = out[i]!
    out[i] = out[j]!
    out[j] = swap
  }
  return out
}

/** Order the includable cards by the stated rule (RQS-002 rule 3). */
function orderCards(
  cards: readonly SearchSessionCardRow[],
  order: SearchSessionOrder,
  rng: () => number,
): SearchSessionCardRow[] {
  if (order === 'shuffled') return shuffle(cards, rng)
  if (order === 'newest') {
    return [...cards].sort(
      (a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.id - a.id,
    )
  }
  return [...cards].sort((a, b) => staleKey(a).localeCompare(staleKey(b)) || a.id - b.id)
}

/**
 * Build the session queue from the query's answer.
 *
 * `cards` is what the query returned this time (RQS-002 rule 1: the caller runs the query, never this
 * module, and never at save time). Exclusions happen before the cap so a cap of 20 means twenty cards
 * the learner will actually be served, not twenty minus the ones that were dropped.
 */
export function planSearchSession(input: {
  name: string
  query: string
  mode: SearchSessionMode
  order?: SearchSessionOrder
  /** A learner may lower the cap for this session only; omitting it uses the stated cap. */
  cap?: number
  cards: readonly SearchSessionCardRow[]
  asOf?: Date
  rng?: () => number
}): SearchSessionResult {
  const query = input.query.trim()
  if (query === '') return { ok: false, error: 'empty-query' }
  if (input.mode !== 'count' && input.mode !== 'practice')
    return { ok: false, error: 'unknown-mode' }
  const order = input.order ?? DEFAULT_SEARCH_SESSION_ORDER
  if (order !== 'stale' && order !== 'newest' && order !== 'shuffled') {
    return { ok: false, error: 'unknown-order' }
  }
  const cap = input.cap ?? SEARCH_SESSION_CAP
  if (!Number.isInteger(cap) || cap < SEARCH_SESSION_MIN_CAP)
    return { ok: false, error: 'cap-too-low' }
  // Raising the cap past the stated one is refused with a reason, never clamped (RQS-002 rule 2).
  if (cap > SEARCH_SESSION_CAP) return { ok: false, error: 'cap-too-high' }

  const asOf = input.asOf ?? new Date()
  const excluded: SearchSessionExcluded = { total: 0, suspended: 0, buried: 0, retired: 0 }
  const includable: SearchSessionCardRow[] = []
  for (const card of input.cards) {
    const reason = exclusionOf(card, asOf)
    // Practice keeps every card (RQS-001 rule 3 and 4): practising a suspended card is legitimate.
    if (reason && input.mode === 'count') {
      excluded.total += 1
      excluded[reason] += 1
      continue
    }
    includable.push(card)
  }

  if (input.cards.length === 0) return { ok: false, error: 'empty-result' }
  if (includable.length === 0) return { ok: false, error: 'all-excluded' }

  const ordered = orderCards(includable, order, input.rng ?? Math.random).slice(0, cap)
  return {
    ok: true,
    session: {
      name: input.name,
      query,
      mode: input.mode,
      order,
      cap,
      queue: ordered.map((card) => card.id),
      excluded,
    },
  }
}

/**
 * Drop the cards already handled in this sitting (RQS-002 rules 4 and 5). The caller passes the ids it
 * has served or graded; a card that still matches the query never re-enters, because a session that
 * loops its own output never ends.
 */
export function advanceSearchSession(
  queue: readonly number[],
  doneIds: readonly number[],
): number[] {
  const done = new Set(doneIds)
  return queue.filter((id) => !done.has(id))
}

/** The next card to serve, or `null` when the session is finished. */
export function nextSearchSessionCard(
  queue: readonly number[],
  doneIds: readonly number[],
): number | null {
  return advanceSearchSession(queue, doneIds)[0] ?? null
}

/** How far through the queue the learner is, for the session header ("3 of 20"). */
export function searchSessionProgress(
  queue: readonly number[],
  doneIds: readonly number[],
): { done: number; total: number } {
  const done = new Set(doneIds)
  const served = queue.filter((id) => done.has(id)).length
  return { done: served, total: queue.length }
}

/**
 * The session-end summary lines (RQS-003 rule 2, shaped by SUM-001): which search, which mode, how many
 * graded, how many excluded. Practice sessions say in one line that nothing was recorded (rule 4).
 */
export interface SearchSessionSummary {
  source: { kind: 'saved_search'; name: string }
  mode: SearchSessionMode
  graded: number
  excluded: SearchSessionExcluded
  /** The i18n key of the line that states what this session did or did not write. */
  noteKey: 'l6.searchSession.summary.counted' | 'l6.searchSession.summary.practice'
}

export function searchSessionSummary(session: SearchSession, graded: number): SearchSessionSummary {
  return {
    source: { kind: 'saved_search', name: session.name },
    mode: session.mode,
    graded: session.mode === 'count' ? graded : 0,
    excluded: session.excluded,
    noteKey:
      session.mode === 'count'
        ? 'l6.searchSession.summary.counted'
        : 'l6.searchSession.summary.practice',
  }
}

/** Days since a card was last reviewed, or `null` when it never was. Used by the order labels. */
export function daysSinceReview(
  card: SearchSessionCardRow,
  asOf: Date = new Date(),
): number | null {
  if (!card.lastReview) return null
  return Math.floor((asOf.getTime() - Date.parse(card.lastReview)) / DAY_MS)
}
