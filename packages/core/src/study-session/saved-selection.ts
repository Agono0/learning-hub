/**
 * A saved custom selection (spec 10.111 FDK-001, FDK-002).
 *
 * A saved selection is a query, not a container: it keeps the builder's own parameters and the
 * membership is recomputed every time it opens, so a card's deck, scheduling state and history stay
 * exactly where they are. Its description line is generated from the stored query and never from
 * free text, because prose drifts from the query and the query is the truth.
 */
export const SAVED_SELECTION_NAME_MAX = 60

export type SelectionQuery = Record<string, string>

/** The parameters a saved selection may carry: the builder's own set, nothing else. */
const ALLOWED = new Set([
  'deckIds',
  'tags',
  'states',
  'minLapses',
  'maxLapses',
  'recallBelow',
  'dueByDays',
  'sort',
  'limit',
])

export function cleanSelectionQuery(input: unknown): SelectionQuery {
  const out: SelectionQuery = {}
  if (!input || typeof input !== 'object') return out
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (!ALLOWED.has(key)) continue
    if (value === null || value === undefined) continue
    const text = String(value).trim()
    if (text === '') continue
    out[key] = text
  }
  return out
}

export function cleanSelectionName(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const name = input.trim().replace(/\s+/g, ' ')
  if (name.length === 0) return null
  return name.slice(0, SAVED_SELECTION_NAME_MAX)
}

/** True when the query would gather nothing in particular: no scope, no filter. */
export function isOpenQuery(query: SelectionQuery): boolean {
  return (
    Object.keys(cleanSelectionQuery(query)).filter((key) => key !== 'sort' && key !== 'limit')
      .length === 0
  )
}

export interface DescriptionPart {
  /** The catalogue key that carries the words, and its values. */
  key: string
  values: Record<string, string | number>
}

/**
 * The one-line description of what a saved selection gathers, generated from its query: "due and new
 * cards tagged verb, up to 30, shuffled". The caller localises each part, so the line follows the
 * learner's language while staying a pure function of the stored query.
 */
export function describeSelection(query: SelectionQuery): DescriptionPart[] {
  const clean = cleanSelectionQuery(query)
  const parts: DescriptionPart[] = []

  const states = (clean.states ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  const stateWords = states
    .map((state) => ({ 0: 'new', 1: 'learning', 2: 'review', 3: 'relearning' })[state] ?? '')
    .filter(Boolean)
  if (stateWords.length > 0) {
    parts.push({ key: 'l11b.selection.part.states', values: { states: stateWords.join(', ') } })
  }

  const tags = (clean.tags ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (tags.length > 0) {
    parts.push({ key: 'l11b.selection.part.tags', values: { tags: tags.join(', ') } })
  }

  if (clean.deckIds) {
    const count = clean.deckIds.split(',').filter(Boolean).length
    parts.push({ key: 'l11b.selection.part.decks', values: { count } })
  } else {
    parts.push({ key: 'l11b.selection.part.allDecks', values: {} })
  }

  if (clean.minLapses) {
    parts.push({ key: 'l11b.selection.part.minLapses', values: { count: clean.minLapses } })
  }
  if (clean.recallBelow) {
    parts.push({ key: 'l11b.selection.part.recall', values: { value: clean.recallBelow } })
  }
  if (clean.dueByDays) {
    parts.push({ key: 'l11b.selection.part.dueBy', values: { days: clean.dueByDays } })
  }
  if (clean.limit) {
    parts.push({ key: 'l11b.selection.part.limit', values: { count: clean.limit } })
  }
  parts.push({ key: 'l11b.selection.part.sort', values: { sort: clean.sort ?? 'most-overdue' } })
  return parts
}
