/**
 * Import preview rules (spec 17.70 IRS-003), pure and shared by the route and the page.
 *
 * A dry run parses and validates a file exactly as the real import does, writes nothing, and
 * answers with the same counts plus a handful of sample cards. Two small pieces of that are pure
 * and live here so the server and the tests agree on them:
 * - which text stands for a card in the sample list (its front), cut to {@link SAMPLE_TEXT_MAX}
 *   characters, and which cards are sampled ({@link PREVIEW_SAMPLE_COUNT} of the valid ones, in
 *   file order);
 * - the shape of the answer ({@link ImportPreview}), so the page never guesses a field.
 *
 * Decision: the sample text is the front of the card as the learner would first see it. Formats
 * with no front (occlusion, sketch and the like) show their format name instead of an invented
 * text, because inventing a sentence for a card would misdescribe what will be imported.
 */

/** How many sample cards a preview shows. */
export const PREVIEW_SAMPLE_COUNT = 5

/** Longest sample text in characters; longer fronts end with an ellipsis within this limit. */
export const SAMPLE_TEXT_MAX = 80

/** The minimal card shape the sampler reads (the importer's validated card). */
export interface SampleSource {
  type: string
  content: Record<string, unknown>
}

export interface PreviewSample {
  type: string
  /** The card front, whitespace collapsed, at most {@link SAMPLE_TEXT_MAX} characters. */
  text: string
}

/** The dry-run answer of POST /api/import. */
export interface ImportPreview {
  ok: true
  dryRun: true
  /** Cards that will be created. */
  wouldImport: number
  /** Cards that fail validation and will be skipped. */
  wouldReject: number
  /** Note types the importer does not support (their notes are not imported). */
  skippedModels: string[]
  /** The final deck name, including a collision suffix. */
  deckName: string
  samples: PreviewSample[]
}

/** The field that holds the first-seen text for each card format that has one. */
const FRONT_FIELDS: Record<string, [string, string]> = {
  basic: ['basic', 'front'],
  cloze: ['cloze', 'text'],
  mcq: ['mcq', 'question'],
  typein: ['typein', 'question'],
  grammar: ['grammar', 'sentence'],
  sketch: ['sketch', 'prompt'],
}

/** Collapse whitespace and cut to `max` characters, marking a cut with an ellipsis inside the limit. */
export function cutText(raw: string, max: number = SAMPLE_TEXT_MAX): string {
  const clean = raw.replace(/\s+/g, ' ').trim()
  const chars = Array.from(clean)
  if (chars.length <= max) return clean
  return `${chars.slice(0, max - 1).join('')}…`
}

/** The sample text of one card, or its format name when the format has no text front. */
export function sampleText(card: SampleSource): string {
  const field = FRONT_FIELDS[card.type]
  if (field) {
    const group = card.content[field[0]]
    if (group && typeof group === 'object') {
      const value = (group as Record<string, unknown>)[field[1]]
      if (typeof value === 'string' && value.trim() !== '') return cutText(value)
    }
  }
  return card.type
}

/** The first {@link PREVIEW_SAMPLE_COUNT} valid cards, in file order, as sample rows. */
export function pickSamples(cards: readonly SampleSource[]): PreviewSample[] {
  return cards
    .slice(0, PREVIEW_SAMPLE_COUNT)
    .map((card) => ({ type: card.type, text: sampleText(card) }))
}
