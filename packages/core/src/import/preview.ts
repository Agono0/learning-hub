/**
 * The five-card sample a dry run shows (spec 17.70, IRS-003 rule 1).
 *
 * A preview that only says "will import 118 cards" is the same number the real import gives; the reason
 * to look first is to see WHICH cards, in the learner's own order, so a file that parsed into the wrong
 * shape (every front in the back field, an HTML export, a deck of empty clozes) is visible before a deck
 * exists.
 *
 * The sample reads the card's own prompt field per type and never composes one: a card with no text (an
 * occlusion of an image, an exercise the sample does not read) returns an empty `front`, and the caller
 * shows the card's type instead. Inventing a label like "(image card)" here would put words in a card
 * that the learner did not write, and the preview's whole job is to show what they did write.
 *
 * Fronts are cut at 80 characters (IRS-003 rule 1) after collapsing whitespace, because an Anki front
 * can be a paragraph of HTML and a preview line is not the place for it.
 */

/** How many cards a dry run shows (IRS-003 rule 1). */
export const PREVIEW_SAMPLE_COUNT = 5

/** How long a sampled front may be before it is cut (IRS-003 rule 1). */
export const PREVIEW_FRONT_CHARS = 80

export interface PreviewSample {
  /** The card's format, so the preview can say what kind of card it is. */
  type: string
  /** The card's own prompt text, whitespace-collapsed and cut; empty when the card has none. */
  front: string
}

/** The card's own prompt field for its type, or null when this sample does not read that type. */
function promptOf(type: string, content: Record<string, unknown>): string | null {
  const field = (name: string): string | null => {
    const value = content[name]
    return typeof value === 'string' ? value : null
  }
  const nested = (name: string, key: string): string | null => {
    const block = content[name]
    if (!block || typeof block !== 'object') return null
    const value = (block as Record<string, unknown>)[key]
    return typeof value === 'string' ? value : null
  }
  switch (type) {
    case 'basic':
      return nested('basic', 'front')
    case 'cloze':
      return nested('cloze', 'text')
    case 'mcq':
      return nested('mcq', 'question')
    case 'typein':
      return nested('typein', 'question')
    case 'sketch':
      return nested('sketch', 'prompt')
    case 'proof_step':
      return nested('proof_step', 'theorem')
    case 'grammar':
      return nested('grammar', 'sentence')
    default:
      return field(type) ?? null
  }
}

/**
 * Collapse whitespace, cut at the limit with an ellipsis, and never return a made-up string.
 * Counted in characters, not UTF-16 units, so an Arabic front or an emoji is cut between
 * characters and never through a surrogate pair.
 */
function shorten(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  const chars = Array.from(clean)
  if (chars.length <= PREVIEW_FRONT_CHARS) return clean
  return `${chars.slice(0, PREVIEW_FRONT_CHARS - 1).join('')}…`
}

/** The first few cards of an import, as a dry run shows them. */
export function previewSamples(
  cards: readonly { type: string; content: unknown }[],
  limit: number = PREVIEW_SAMPLE_COUNT,
): PreviewSample[] {
  const out: PreviewSample[] = []
  for (const card of cards) {
    if (out.length >= limit) break
    const content =
      card.content && typeof card.content === 'object'
        ? (card.content as Record<string, unknown>)
        : {}
    const prompt = promptOf(card.type, content)
    out.push({ type: card.type, front: prompt === null ? '' : shorten(prompt) })
  }
  return out
}
