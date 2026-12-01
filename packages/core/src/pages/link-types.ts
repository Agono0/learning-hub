/**
 * Link types and the context line (spec 05 KNW-180, KNW-181).
 *
 * A page link carries one of six types and, optionally, one line saying why the two pages are
 * connected. The type names a direction from the source to the target, so the target side shows the
 * inverse word, never the same one. The vocabulary is closed: a seventh type needs a schema change,
 * because the type is a filter key. Links indexed before annotations existed read as `related` and
 * the surfaces mark them as defaulted rather than pretending someone chose it.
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
/** One line, counted in grapheme clusters so an Arabic word is never cut inside a join. */
export const MAX_LINK_CONTEXT = 280

const TYPE_SET: ReadonlySet<string> = new Set(LINK_TYPES)

export function isLinkType(value: unknown): value is LinkType {
  return typeof value === 'string' && TYPE_SET.has(value)
}

/** The type a stored or submitted value means, or null when it is not in the vocabulary. */
export function parseLinkType(value: unknown): LinkType | null {
  return isLinkType(value) ? value : null
}

/** The word the target side shows: the inverse of the direction, not the source word. */
export const INVERSE_LABEL: Record<LinkType, string> = {
  related: 'related',
  supports: 'supportedBy',
  contradicts: 'contradictedBy',
  refines: 'refinedBy',
  'parent-of': 'childOf',
  prereq: 'unlocks',
}

export function typeLabelKey(type: LinkType): string {
  return `links.type.${type}`
}

export function inverseLabelKey(type: LinkType): string {
  return `links.type.inverse.${INVERSE_LABEL[type]}`
}

/** Grapheme clusters, not code units, so a combining mark or an emoji stays whole. */
export function linkContextClusters(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return [...segmenter.segment(text)].map((s) => s.segment)
}

export function linkContextLength(text: string): number {
  return linkContextClusters(text).length
}

/** Cut to the cap on a cluster boundary. Shorter text is returned unchanged. */
export function clampLinkContext(text: string): string {
  const clusters = linkContextClusters(text)
  return clusters.length <= MAX_LINK_CONTEXT ? text : clusters.slice(0, MAX_LINK_CONTEXT).join('')
}

/** A trimmed empty line means "no context", which is stored as null and never as ''. */
export function normalizeLinkContext(text: string | null | undefined): string | null {
  if (text == null) return null
  const trimmed = text.trim()
  return trimmed.length === 0 ? null : clampLinkContext(trimmed)
}

/** Links are identified by where they were written, so a rebuild of the index keeps the annotation. */
export function linkAnnotationKey(sourceBlockId: string, occurrence: number): string {
  return `${sourceBlockId}:${occurrence}`
}

export type LinkTypeCounts = Record<LinkType | 'untyped', number>

/** How many links of each type. `untyped` is a link with no annotation or an unknown stored value. */
export function countLinkTypes(links: readonly { type?: string | null }[]): LinkTypeCounts {
  const counts: LinkTypeCounts = {
    related: 0,
    supports: 0,
    contradicts: 0,
    refines: 0,
    'parent-of': 0,
    prereq: 0,
    untyped: 0,
  }
  for (const link of links) {
    const type = parseLinkType(link.type)
    counts[type ?? 'untyped']++
  }
  return counts
}

/**
 * The generic relation count: related and untyped links only. A prereq is a learning edge and is
 * counted on its own, so a prerequisite is never also read as a relation (KNW-180 rule 5).
 */
export function relatedLinkCount(links: readonly { type?: string | null }[]): number {
  const counts = countLinkTypes(links)
  return counts.related + counts.untyped
}
