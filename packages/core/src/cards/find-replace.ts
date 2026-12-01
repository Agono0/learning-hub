/**
 * Find and replace across cards (spec 10.99, FNR-001 and FNR-002).
 *
 * Text surgery, nothing else. The find string is literal (never a pattern), the learner sees the count
 * and a sample before it runs, and only the stated text field of the stated selection changes:
 * scheduling, tags and the card's own note are untouched. Fields that hold media or generated keys are
 * refused, because a string swap inside an image reference corrupts a link nobody can see, and a match
 * that would rewrite a cloze marker is refused with the card listed, because rewriting a cloze index
 * invalidates the card's own structure.
 *
 * The rules are pure and synchronous; the transaction and the undo journal live in `@learning-hub/db`
 * (`card-replace`) and the route in `apps/web/src/server/handlers/cards/bulk-replace`.
 */

/** The text fields a replacement may touch, in the shape `content` stores them. */
export const REPLACE_TEXT_FIELDS = [
  'basic.front',
  'basic.back',
  'cloze.text',
  'mcq.prompt',
  'typein.prompt',
  'proof_step.prompt',
  'grammar.prompt',
  'matching.prompt',
] as const

export type ReplaceField = (typeof REPLACE_TEXT_FIELDS)[number]

/**
 * Fields that carry a media reference or a generated key. They are listed so the dialog can say what it
 * will not touch, and a request naming one is refused rather than ignored (FNR-001.5).
 */
export const REPLACE_REFUSED_FIELDS = [
  'basic.imageId',
  'occlusion.imageId',
  'occlusion.rects',
  'sketch.imageUrl',
  'audio.url',
  'tts.key',
  'tags',
  'note',
] as const

export type RefusalReason = 'cloze_structure' | 'refused_field' | 'empty_find' | 'no_field'

export interface ReplaceCard {
  id: number
  content: unknown
  /** The card's format, when the caller has it: the history records which format a version had. */
  type?: string
}

export interface ReplaceMatch {
  cardId: number
  before: string
  after: string
}

export interface ReplaceRefused {
  cardId: number
  reason: RefusalReason
}

export interface ReplacePlan {
  ok: boolean
  refusal?: RefusalReason
  field: string
  matches: ReplaceMatch[]
  refused: ReplaceRefused[]
  /** Every card the replacement would change. The dialog names this number before it runs. */
  count: number
}

export interface ReplaceOptions {
  field: string
  find: string
  replace: string
  /** Default on: "us" and "US" are both real strings in a language deck (FNR-001.2). */
  caseSensitive?: boolean
  /** The Arabic axis, separate from case: diacritics and alef forms (FNR-001.8). */
  normalizeArabic?: boolean
}

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g

/** Diacritics off, tatweel off, alef and ya forms unified: the comparison the browser search uses. */
export function normalizeArabicText(text: string): string {
  return text
    .replace(TASHKEEL, '')
    .replace(/\u0640/g, '')
    .replace(/[\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
}

/** Read one text field out of a card's content, or null when the card does not carry it. */
export function readField(content: unknown, field: string): string | null {
  const [head, tail] = field.split('.')
  if (!head || !tail) return null
  const group = (content as Record<string, Record<string, unknown>> | null)?.[head]
  const value = group?.[tail]
  return typeof value === 'string' ? value : null
}

/** Write one text field back into a card's content, leaving every other key exactly as it was. */
export function writeField(content: unknown, field: string, value: string): unknown {
  const [head, tail] = field.split('.')
  if (!head || !tail) return content
  const source = (content ?? {}) as Record<string, Record<string, unknown>>
  return { ...source, [head]: { ...(source[head] ?? {}), [tail]: value } }
}

/** Whether `find` occurs in `text` under the two stated axes. */
export function matchesLiteral(
  text: string,
  find: string,
  options: { caseSensitive?: boolean; normalizeArabic?: boolean } = {},
): boolean {
  const caseSensitive = options.caseSensitive ?? true
  const fold = (value: string) => {
    let out = options.normalizeArabic ? normalizeArabicText(value) : value
    if (!caseSensitive) out = out.toLowerCase()
    return out
  }
  return fold(text).includes(fold(find))
}

/** Every literal occurrence, replaced at once. No patterns, no backreferences, no `$` surprises. */
export function replaceLiteral(
  text: string,
  find: string,
  replacement: string,
  options: { caseSensitive?: boolean; normalizeArabic?: boolean } = {},
): string {
  const caseSensitive = options.caseSensitive ?? true
  if (caseSensitive && !options.normalizeArabic) return text.split(find).join(replacement)
  // Folding can drop characters (diacritics, tatweel), so every folded index remembers where it came
  // from in the original text and the replacement is spliced there, not at the folded offset.
  const foldChar = (ch: string) => {
    let out = options.normalizeArabic ? normalizeArabicText(ch) : ch
    if (!caseSensitive) out = out.toLowerCase()
    return out
  }
  let foldedText = ''
  const origin: number[] = []
  for (let i = 0; i < text.length; i += 1) {
    const folded = foldChar(text[i]!)
    for (const ch of folded) {
      foldedText += ch
      origin.push(i)
    }
  }
  const foldedFind = [...find].map(foldChar).join('')
  if (foldedFind === '') return text
  let out = ''
  let cursor = 0
  let foldedCursor = 0
  let at = foldedText.indexOf(foldedFind, foldedCursor)
  while (at !== -1) {
    const start = origin[at] ?? text.length
    const end = (origin[at + foldedFind.length - 1] ?? start) + 1
    out += text.slice(cursor, start) + replacement
    cursor = end
    foldedCursor = at + foldedFind.length
    at = foldedText.indexOf(foldedFind, foldedCursor)
  }
  return out + text.slice(cursor)
}

/** Whether a cloze body's markers would be rewritten by this match (FNR-001.7). */
export function touchesClozeMarker(text: string, find: string, options: ReplaceOptions): boolean {
  const markers: Array<[number, number]> = []
  const re = /\{\{c\d+::[\s\S]*?\}\}/g
  for (let m = re.exec(text); m; m = re.exec(text)) markers.push([m.index, m.index + m[0].length])
  if (markers.length === 0) return false
  const needle = options.normalizeArabic ? normalizeArabicText(find) : find
  const haystack = options.normalizeArabic ? normalizeArabicText(text) : text
  const at = haystack.indexOf(needle)
  if (at === -1) return false
  return markers.some(([start, end]) => at >= start && at < end)
}

/**
 * Work out what a replacement would do before it does it: the matches, the refusals, and the count the
 * confirm names again (FNR-001.3).
 */
export function planReplace(cards: ReplaceCard[], options: ReplaceOptions): ReplacePlan {
  const field = options.field
  const empty: ReplacePlan = { ok: true, field, matches: [], refused: [], count: 0 }
  if (options.find === '') return { ...empty, ok: false, refusal: 'empty_find' }
  if ((REPLACE_REFUSED_FIELDS as readonly string[]).includes(field)) {
    return { ...empty, ok: false, refusal: 'refused_field' }
  }
  if (!(REPLACE_TEXT_FIELDS as readonly string[]).includes(field)) {
    return { ...empty, ok: false, refusal: 'no_field' }
  }

  const matches: ReplaceMatch[] = []
  const refused: ReplaceRefused[] = []
  for (const card of cards) {
    const before = readField(card.content, field)
    if (before === null) continue
    if (!matchesLiteral(before, options.find, options)) continue
    if (field === 'cloze.text' && touchesClozeMarker(before, options.find, options)) {
      refused.push({ cardId: card.id, reason: 'cloze_structure' })
      continue
    }
    matches.push({
      cardId: card.id,
      before,
      after: replaceLiteral(before, options.find, options.replace, options),
    })
  }
  return { ok: true, field, matches, refused, count: matches.length }
}

/**
 * The change log line: the field, the count and the two lengths, never the strings themselves, because
 * the log is a deck-facing record and the strings may be the card content (FNR-001.4).
 */
export function replaceLogLine(input: {
  field: string
  count: number
  findLength: number
  replaceLength: number
}): string {
  return `replaced text in ${input.field} on ${input.count} cards (${input.findLength} to ${input.replaceLength} characters)`
}
