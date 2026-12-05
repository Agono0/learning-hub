/**
 * Reading Studio — the incidental gloss list (MTC-701).
 *
 * One place builds the vocabulary and matches it against the fragment text, so the
 * reader and the core helper can never disagree about what a card front is, how it is
 * normalized, or how many cards the list covered. The page only renders the result.
 */
import {
  buildIncidentalGlossMap,
  extractIncidentalGlossTokens,
  INCIDENTAL_GLOSS_CARD_LIMIT,
} from '@learning-hub/core/circadian/index'

/** A card as the reader receives it: flat fields, or the legacy `content` bag. */
export interface ReadingGlossCard {
  id: number
  front?: string | null
  back?: string | null
  content?: Record<string, unknown> | null
}

export interface ReadingGlossItem {
  word: string
  cardId: number
  definition: string
}

export interface ReadingGlossList {
  /** One item per distinct normalized word, in the order the text mentions it. */
  items: ReadingGlossItem[]
  /** How many cards the vocabulary was built from. */
  consideredCards: number
  /** True when the card list was longer than the limit, so some words cannot match. */
  truncated: boolean
}

function pickString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Reads the front and back from either shape the cards API returns. */
export function readingGlossCardText(card: ReadingGlossCard): {
  front: string
  back: string | null
} {
  const front = card.front ?? pickString(card.content?.front)
  const rawBack = card.back ?? pickString(card.content?.back)
  const back = rawBack.trim()
  return { front: front.trim(), back: back.length > 0 ? back : null }
}

/**
 * Builds the gloss list for one fragment.
 *
 * Only the first `limit` cards are considered; `truncated` tells the reader to say so
 * rather than silently hiding the rest of the vocabulary. A word is listed once, at its
 * first mention, and only when a card matched it.
 */
export function readingGlossList(
  text: string | null | undefined,
  cards: ReadonlyArray<ReadingGlossCard> | null | undefined,
  limit: number = INCIDENTAL_GLOSS_CARD_LIMIT,
): ReadingGlossList {
  const vocab = buildIncidentalGlossMap(
    (cards ?? []).map((card) => ({ id: card.id, ...readingGlossCardText(card) })),
    limit,
  )
  const empty: ReadingGlossList = {
    items: [],
    consideredCards: vocab.consideredCards,
    truncated: vocab.truncated,
  }
  if (!text || vocab.map.size === 0) return empty

  const seen = new Map<string, ReadingGlossItem>()
  for (const token of extractIncidentalGlossTokens(text, vocab.map)) {
    if (token.isKnown || token.cardId === undefined || !token.definition) continue
    if (seen.has(token.normalized)) continue
    seen.set(token.normalized, {
      word: token.word,
      cardId: token.cardId,
      definition: token.definition,
    })
  }
  return {
    items: Array.from(seen.values()),
    consideredCards: vocab.consideredCards,
    truncated: vocab.truncated,
  }
}
