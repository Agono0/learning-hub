/**
 * Link types and the link context line (spec 05.09 KNW-180, KNW-181).
 *
 * The six types are the whole vocabulary the schema already stores:
 * related, supports, contradicts, refines, parent-of and prereq. A link with
 * no type reads as related and is marked `defaulted`, so a migration gap is
 * visible rather than assumed. A type describes the direction from source to
 * target; the target side shows the inverse label, never the source label.
 * A prereq link is the only type the learning surfaces read and is kept out
 * of the generic related count so a prerequisite is not counted twice.
 *
 * Context is one line of at most 280 grapheme clusters, written by the person
 * and never inferred from surrounding text.
 *
 * Pure: no storage, no network.
 */

export const LINK_TYPES = [
  'related',
  'supports',
  'contradicts',
  'refines',
  'parent-of',
  'prereq',
] as const
export type LinkType = (typeof LINK_TYPES)[number]

export const DEFAULT_LINK_TYPE: LinkType = 'related'

export function isLinkType(value: unknown): value is LinkType {
  return typeof value === 'string' && (LINK_TYPES as readonly string[]).includes(value)
}

/** A stored type, or null when the value is not one of the six. */
export function parseLinkType(value: unknown): LinkType | null {
  return isLinkType(value) ? value : null
}

export type TypeLabel =
  | { ok: true; type: LinkType; defaulted: boolean }
  | { ok: false; refused: 'unknown-type'; value: string }

/** A link created before the type column existed reads as related and is marked defaulted. */
export function readLinkType(stored: unknown): TypeLabel {
  if (stored === undefined || stored === null || stored === '') {
    return { ok: true, type: DEFAULT_LINK_TYPE, defaulted: true }
  }
  const t = parseLinkType(stored)
  return t
    ? { ok: true, type: t, defaulted: false }
    : { ok: false, refused: 'unknown-type', value: String(stored) }
}

/** The label shown on the target side, which is the inverse of the source word. */
export const INVERSE_LABEL: Record<LinkType, string> = {
  related: 'related',
  supports: 'supported by',
  contradicts: 'contradicted by',
  refines: 'refined by',
  'parent-of': 'child of',
  prereq: 'required by',
}

export function inverseLabel(type: LinkType): string {
  return INVERSE_LABEL[type]
}

/** A prereq link never counts as a generic relation. */
export function countsAsRelation(type: LinkType): boolean {
  return type !== 'prereq'
}

/** The generic related count over a set of links, with prereq links left out. */
export function relationCount(types: readonly LinkType[]): number {
  return types.filter(countsAsRelation).length
}

export interface TypeCount {
  type: LinkType
  count: number
}

/** Counts per type in the fixed vocabulary order, so a filter list never reorders. */
export function countByType(types: readonly LinkType[]): TypeCount[] {
  return LINK_TYPES.map((type) => ({ type, count: types.filter((t) => t === type).length }))
}

/** A multi select filter keeps the vocabulary order and drops unknown values. */
export function filterByTypes(types: readonly LinkType[], selected: readonly string[]): LinkType[] {
  const wanted = new Set(selected.filter(isLinkType))
  return types.filter((t) => wanted.has(t))
}

export const CONTEXT_LIMIT = 280

const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter

function graphemes(text: string): string[] {
  if (!Segmenter) return [...text]
  return [...new Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(
    (s) => s.segment,
  )
}

/** The cap counts grapheme clusters, so Arabic is never cut inside a letter join. */
export function cutContext(text: string): string {
  const parts = graphemes(text)
  return parts.length <= CONTEXT_LIMIT ? text : parts.slice(0, CONTEXT_LIMIT).join('')
}

export type ContextCheck =
  { ok: true; text: string; empty: boolean } | { ok: false; refused: 'too-long'; limit: number }

/** One line: line breaks collapse to a space, the result is trimmed, then cut to the cap. */
export function checkContext(raw: string | undefined | null): ContextCheck {
  const one = (raw ?? '').replace(/\s+/g, ' ').trim()
  if (graphemes(one).length > CONTEXT_LIMIT)
    return { ok: false, refused: 'too-long', limit: CONTEXT_LIMIT }
  return { ok: true, text: one, empty: one === '' }
}

/** A link with no context offers the add action; it never shows placeholder text that reads as the user's note. */
export function showsAddContext(context: string | undefined | null): boolean {
  return (context ?? '').trim() === ''
}

/** The search snippet is the context itself, cut to the cap. */
export function contextSnippet(context: string): string {
  return cutContext(context.replace(/\s+/g, ' ').trim())
}
