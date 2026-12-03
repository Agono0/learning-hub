/**
 * A custom session's selection (spec 10.107 CSM-001).
 *
 * The learner names a source, a state filter, a size and an order, and the builder says how many
 * cards that yields before anything starts, because "review my biology tag" promising four hundred
 * cards is a different act than promising twelve. Suspended cards stay out unless asked: suspension
 * is a promise, and a custom session is not a back door around it. Nothing here reads a database or
 * a clock; the caller passes the candidate rows and an `rng`, so the same selection is testable and
 * identical everywhere.
 */

export const CUSTOM_SESSION_STATES = ['due', 'new', 'all'] as const
export type CustomSessionState = (typeof CUSTOM_SESSION_STATES)[number]

export const CUSTOM_SESSION_ORDERS = ['scheduled', 'shuffled', 'newest', 'hardest'] as const
export type CustomSessionOrder = (typeof CUSTOM_SESSION_ORDERS)[number]

export const MAX_CUSTOM_SESSION_SIZE = 500

/** The fields the selection needs from a card row; nothing about its content. */
export interface CustomCandidate {
  id: number
  state: number
  due: string
  createdAt?: string | null
  lapses?: number | null
  stability?: number | null
  suspended?: boolean | null
}

export interface CustomSelectionRequest {
  state: CustomSessionState
  order: CustomSessionOrder
  size: number
  /** False by default: suspension is a promise (CSM-001.2). */
  includeSuspended?: boolean
}

export interface CustomSelection {
  /** The count the builder states before the session starts (CSM-001.1). */
  count: number
  cards: CustomCandidate[]
}

const isNew = (card: CustomCandidate) => card.state === 0

/** Hardest first reads lapses, then the weakest stability, because a lapse is the plainest signal. */
const harder = (a: CustomCandidate, b: CustomCandidate) =>
  (b.lapses ?? 0) - (a.lapses ?? 0) || (a.stability ?? 0) - (b.stability ?? 0) || a.id - b.id

export function buildCustomSelection(
  candidates: CustomCandidate[],
  request: CustomSelectionRequest,
  rng: () => number = Math.random,
  now: Date = new Date(),
): CustomSelection {
  const eligible = candidates.filter((card) => {
    if (card.suspended && !request.includeSuspended) return false
    if (request.state === 'new') return isNew(card)
    if (request.state === 'due') return !isNew(card) && Date.parse(card.due) <= now.getTime()
    return true
  })

  const ordered = [...eligible]
  switch (request.order) {
    case 'shuffled': {
      // Fisher-Yates on a copy, so the caller's array is never reordered behind its back.
      for (let i = ordered.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1))
        ;[ordered[i], ordered[j]] = [ordered[j]!, ordered[i]!]
      }
      break
    }
    case 'newest':
      ordered.sort(
        (a, b) => Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? '') || b.id - a.id,
      )
      break
    case 'hardest':
      ordered.sort(harder)
      break
    case 'scheduled':
    default:
      ordered.sort((a, b) => Date.parse(a.due) - Date.parse(b.due) || a.id - b.id)
      break
  }

  const size = Math.max(0, Math.min(Math.trunc(request.size), MAX_CUSTOM_SESSION_SIZE))
  const cards = size === 0 ? [] : ordered.slice(0, size)
  return { count: cards.length, cards }
}

/** A source that yields nothing says so and never opens an empty session (CSM-001.4). */
export function opensEmptySession(selection: CustomSelection): boolean {
  return selection.count === 0
}
