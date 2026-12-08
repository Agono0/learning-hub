/**
 * Anki export (deck import/export feature).
 *
 * - `formatAnkiTxt` — deck → Anki-importable tab-separated text. Only basic and
 *   cloze cards are representable in Anki plain text; other formats are skipped.
 *   Output pairs with {@link parseAnkiTxt} (src/anki.ts) for byte-exact
 *   round-trips: `formatAnkiTxt(parseAnkiTxt(text)) === text` and the cards
 *   survive a `parse → format → parse` cycle unchanged.
 * - `exportDeckToJSON` / `parseHubDeckJson` — our own JSON deck schema, which
 *   can carry EVERY card format (mcq, typein, occlusion, …) losslessly.
 *
 * Pure module (zod only) — safe for client bundles.
 */
import { z } from 'zod'
import { isCardFormat, validateCardContent } from './cards'
import { toAnkiMath } from './notation'
import type { CardContent, CardFormat } from './types'
import { exerciseToText } from './practice/to-text'

/** A card to export: DB rows already match this shape. */
export interface DeckExportCard {
  type: CardFormat
  content: CardContent
  tags?: string[]
}

/** A deck to export: DB rows already match this shape. */
export interface DeckExportInput {
  name: string
  cards: DeckExportCard[]
}

const TAB = '\t'

/**
 * Quote a field for Anki TSV when it contains the separator, a quote or a
 * newline (RFC-4180 style: `"` → `""`, wrapped in quotes). Empty fields are
 * quoted too so they survive as empty rather than disappearing.
 */
function quoteAnkiField(field: string, separator: string): string {
  if (
    field === '' ||
    field.includes(separator) ||
    field.includes('"') ||
    field.includes('\n') ||
    field.includes('\r')
  ) {
    return `"${field.replace(/"/g, '""')}"`
  }
  return field
}

/**
 * Export a deck to Anki-importable plain text (tab-separated, with Anki's
 * `#`-header config lines). Cloze cards keep their `{{cN::answer}}` markers,
 * which is exactly Anki's cloze syntax, so the file can be re-imported by
 * Anki itself. Cards whose format has no Anki plain-text representation
 * (mcq/typein/occlusion/proof_step/grammar/matching) are skipped — use
 * {@link exportDeckToJSON} to keep them.
 */
export function formatAnkiTxt(deck: DeckExportInput): string {
  const hasTags = deck.cards.some((c) => (c.tags?.length ?? 0) > 0)
  const lines: string[] = [
    '#separator:tab',
    '#html:true',
    `#deck:${deck.name.replace(/[\r\n]/g, ' ')}`,
  ]
  if (hasTags) lines.push('#tags column:3')

  for (const card of deck.cards) {
    const tags = hasTags ? TAB + quoteAnkiField((card.tags ?? []).join(' '), TAB) : ''
    if (card.content.cloze) {
      // Anki cloze exports carry the marked text as the only field; when the
      // file has a tags column, keep column count aligned via an empty back field.
      lines.push(
        quoteAnkiField(toAnkiMath(card.content.cloze.text), TAB) + (hasTags ? TAB : '') + tags,
      )
    } else if (card.content.basic) {
      lines.push(
        quoteAnkiField(toAnkiMath(card.content.basic.front), TAB) +
          TAB +
          quoteAnkiField(toAnkiMath(card.content.basic.back), TAB) +
          tags,
      )
    } else if (card.content.exercise) {
      // Practice exercises export as Basic notes (text front/back — lossy).
      const { front, back } = exerciseToText(card.content.exercise)
      lines.push(
        quoteAnkiField(toAnkiMath(front), TAB) + TAB + quoteAnkiField(toAnkiMath(back), TAB) + tags,
      )
    }
    // other formats: not representable in Anki plain text — skipped
  }
  return lines.join('\n')
}

// ─── Our own JSON deck schema ───────────────────────────────────────────────

/** Envelope `kind` marking a Learning HUB deck JSON export. */
export const HUB_DECK_KIND = 'learning-hub-deck'
/** Current schema version written by {@link exportDeckToJSON}. */
export const HUB_DECK_VERSION = 1

/** Full-fidelity JSON deck export (all card formats). */
export interface HubDeckJSON {
  kind: typeof HUB_DECK_KIND
  version: number
  name: string
  cards: { type: CardFormat; content: CardContent; tags: string[] }[]
}

/** Export a deck to our own JSON schema — lossless for every card format. */
export function exportDeckToJSON(deck: DeckExportInput): HubDeckJSON {
  return {
    kind: HUB_DECK_KIND,
    version: HUB_DECK_VERSION,
    name: deck.name,
    cards: deck.cards.map((c) => ({ type: c.type, content: c.content, tags: c.tags ?? [] })),
  }
}

const hubDeckCardSchema = z.object({
  type: z.string().min(1),
  // zod v4: z.unknown() keeps the key required — content must be present.
  content: z.unknown(),
  tags: z.array(z.string()).optional(),
})

const hubDeckSchema = z.object({
  kind: z.literal(HUB_DECK_KIND),
  version: z.number().int(),
  name: z.string().min(1),
  cards: z.array(hubDeckCardSchema),
})

/** Parsed + per-card validated JSON deck, ready for import. */
export interface ParsedHubDeck {
  name: string
  cards: { type: CardFormat; content: CardContent; tags: string[] }[]
  /** 1-based indices of cards that failed content validation. */
  invalidCardIndices: number[]
  /**
   * The same refusals with the validator's own words (spec 17.70, IRS-001 rule 8). The indices above
   * say which cards were dropped; this says why, so the import response can let a learner fix the
   * file instead of guessing. Same order, same 1-based positions.
   */
  invalidCards: {
    index: number
    errors: string[]
    /** The same errors keyed by code, so a reader's catalog can word the refusal. */
    issues?: { code?: string; path?: string }[]
  }[]
}

/**
 * Parse and validate a JSON deck produced by {@link exportDeckToJSON}.
 * Throws an Error with a readable message when the envelope is malformed;
 * cards whose content fails per-format validation are NOT thrown away silently —
 * they are reported via `invalidCardIndices` and omitted from `cards`.
 */
export function parseHubDeckJson(text: string): ParsedHubDeck {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('deck JSON is not valid JSON')
  }
  const parsed = hubDeckSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const path = issue ? issue.path.map(String).join('.') : '?'
    throw new Error(`deck JSON schema mismatch at "${path}": ${issue?.message ?? 'invalid'}`)
  }

  const cards: ParsedHubDeck['cards'] = []
  const invalidCardIndices: number[] = []
  const invalidCards: {
    index: number
    errors: string[]
    issues?: { code?: string; path?: string }[]
  }[] = []
  parsed.data.cards.forEach((card, i) => {
    // The envelope's `type` is a free string, so the union is checked here rather than cast in:
    // an unknown format skips its card the same way a bad payload does, and a format that the
    // schema map and the union ever disagree about still cannot reach the deck.
    if (!isCardFormat(card.type)) {
      invalidCardIndices.push(i + 1)
      // A card whose format this build does not know used to be counted and never explained: the
      // learner saw a refusal count with no line under it for this card, in any language. Word it
      // the way the validator words an unknown format, so one refusal reads the same wherever it
      // came from (cards.ts, `validateCardContent`'s unknown-format branch).
      invalidCards.push({
        index: i + 1,
        errors: [`unknown format: ${String(card.type)}`],
        issues: [{ code: 'unknown_format', path: '' }],
      })
      return
    }
    const validated = validateCardContent(card.type, card.content)
    if (!validated.ok) {
      invalidCardIndices.push(i + 1)
      invalidCards.push({ index: i + 1, errors: validated.errors, issues: validated.issues })
      return
    }
    cards.push({ type: card.type, content: validated.data, tags: card.tags ?? [] })
  })
  return { name: parsed.data.name, cards, invalidCardIndices, invalidCards }
}
