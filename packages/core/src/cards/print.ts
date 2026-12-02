/**
 * Printing cards (spec 10.104 PRK-001).
 *
 * Paper gets the cards and a quiet header line, nothing else: no navigation, no account chrome. Two
 * layouts exist because two ways of drilling exist: `pairs` prints each card's front and back side by
 * side, `duplex` prints every front, then every back in the same order, so a stack can be cut and
 * matched. Card content keeps its own direction per card, so an Arabic card prints right to left
 * inside a left-to-right page.
 */
export const PRINT_LAYOUTS = ['pairs', 'duplex'] as const
export type PrintLayout = (typeof PRINT_LAYOUTS)[number]

export function isPrintLayout(value: unknown): value is PrintLayout {
  return typeof value === 'string' && (PRINT_LAYOUTS as readonly string[]).includes(value)
}

export interface PrintFace {
  /** The words on this face, already the plain text a sheet can carry. */
  text: string
  /** An image reference that prints as the image itself, when the face has one. */
  image: string | null
  /** An audio reference prints as a small mark with its caption: paper cannot play it. */
  audio: string | null
}

export interface PrintCard {
  id: number
  front: PrintFace
  back: PrintFace
}

/** A face's words, plus the media that sits beside them on the card rather than inside the text. */
const faceFrom = (value: unknown, carrier: Record<string, unknown> = {}): PrintFace => {
  const record =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : ({} as Record<string, unknown>)
  const text =
    typeof value === 'string'
      ? value
      : String(record.text ?? record.front ?? record.prompt ?? record.back ?? '')
  const pick = (key: string) =>
    typeof carrier[key] === 'string'
      ? (carrier[key] as string)
      : typeof record[key] === 'string'
        ? (record[key] as string)
        : null
  return { text, image: pick('image'), audio: pick('audio') }
}

/** The two faces of a card in the shape a sheet prints, for every format the app stores. */
export function printCard(card: { id: number; type: string; content: unknown }): PrintCard {
  const content = (card.content ?? {}) as Record<string, unknown>
  const block = (content[card.type] ?? content) as Record<string, unknown>
  // Media references live beside the words (on the block, else on the content root), so each face
  // takes its still and its audio caption from there.
  const carrier = { ...content, ...block }
  return {
    id: card.id,
    front: faceFrom(block.front ?? block.prompt ?? block.text ?? block.question ?? block, carrier),
    back: faceFrom(block.back ?? block.answer ?? block.acceptedAnswers ?? '', carrier),
  }
}

export interface HeaderPart {
  key: string
  values: Record<string, string | number>
}

/** The header line a stack of sheets needs: what deck, which filter, when, how many. */
export function printHeader(input: {
  deckName: string | null
  filter: string | null
  count: number
  date: string
}): HeaderPart[] {
  const parts: HeaderPart[] = []
  if (input.deckName) parts.push({ key: 'l11b.print.deck', values: { name: input.deckName } })
  if (input.filter) parts.push({ key: 'l11b.print.filter', values: { filter: input.filter } })
  parts.push({ key: 'l11b.print.count', values: { count: input.count } })
  parts.push({ key: 'l11b.print.date', values: { date: input.date } })
  return parts
}

/** The duplex stack: every front in order, then every back in the same order, so a cut stack matches. */
export function duplexStacks(cards: PrintCard[]): { fronts: PrintCard[]; backs: PrintCard[] } {
  return { fronts: cards, backs: cards }
}
