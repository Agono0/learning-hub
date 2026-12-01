/**
 * Flashcard block model (spec 02, BLK-246). The block holds a deck of cards in its props. Cards
 * are leaf content with stable ids, so a review history kept elsewhere survives every edit, move
 * and archive. Removing a card with history is the caller's question: `archiveCard` keeps the card
 * out of review, `removeCard` drops it.
 */

export const FLASHCARD_LIMITS = { cards: 500, side: 5000 } as const

export interface Flashcard {
  id: string
  front: string
  back: string
  archived?: boolean
}

function clampSide(value: string): string {
  return value.length > FLASHCARD_LIMITS.side ? value.slice(0, FLASHCARD_LIMITS.side) : value
}

/** The cards the props hold, dropping anything that is not a card and repeated ids. */
export function readCards(props: unknown): Flashcard[] {
  const raw = (props as { cards?: unknown } | null)?.cards
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: Flashcard[] = []
  for (const item of raw.slice(0, FLASHCARD_LIMITS.cards)) {
    if (!item || typeof item !== 'object') continue
    const c = item as Partial<Flashcard>
    if (typeof c.id !== 'string' || c.id === '' || seen.has(c.id)) continue
    seen.add(c.id)
    out.push({
      id: c.id,
      front: clampSide(String(c.front ?? '')),
      back: clampSide(String(c.back ?? '')),
      ...(c.archived === true ? { archived: true } : {}),
    })
  }
  return out
}

/** Cards that take part in a review: archived ones and ones with an empty side are skipped. */
export function reviewable(cards: readonly Flashcard[]): Flashcard[] {
  return cards.filter((c) => c.archived !== true && c.front.trim() !== '' && c.back.trim() !== '')
}

export function addCard(
  cards: readonly Flashcard[],
  card: { id: string; front?: string; back?: string },
  at: number = cards.length,
): Flashcard[] {
  if (cards.length >= FLASHCARD_LIMITS.cards || cards.some((c) => c.id === card.id)) {
    return cards.slice()
  }
  const next = cards.slice()
  next.splice(Math.min(next.length, Math.max(0, at)), 0, {
    id: card.id,
    front: clampSide(card.front ?? ''),
    back: clampSide(card.back ?? ''),
  })
  return next
}

/** Edit one side. The id never changes. */
export function updateCard(
  cards: readonly Flashcard[],
  id: string,
  patch: { front?: string; back?: string },
): Flashcard[] {
  return cards.map((c) =>
    c.id === id
      ? {
          ...c,
          ...(patch.front !== undefined ? { front: clampSide(patch.front) } : {}),
          ...(patch.back !== undefined ? { back: clampSide(patch.back) } : {}),
        }
      : c,
  )
}

export function archiveCard(cards: readonly Flashcard[], id: string, archived = true): Flashcard[] {
  return cards.map((c) => {
    if (c.id !== id) return c
    const { archived: _drop, ...rest } = c
    return archived ? { ...rest, archived: true } : rest
  })
}

export function removeCard(cards: readonly Flashcard[], id: string): Flashcard[] {
  return cards.filter((c) => c.id !== id)
}

export function moveCard(cards: readonly Flashcard[], id: string, to: number): Flashcard[] {
  const from = cards.findIndex((c) => c.id === id)
  if (from < 0 || to < 0 || to >= cards.length || from === to) return cards.slice()
  const next = cards.slice()
  const [card] = next.splice(from, 1)
  next.splice(to, 0, card!)
  return next
}

/** A card order for one review sitting. The stored order never changes (BLK-246.4). */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
