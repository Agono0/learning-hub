/**
 * Entity links across content kinds (spec 05.13 KNW-320).
 *
 * A link stores the target kind and id, so a page link and a card link never
 * collide on the same numeric id. A card reference shows the front text cut
 * to 80 characters with the full text in the tooltip and opens the card in a
 * side panel. A deleted card leaves a removed state with a create-from-this-
 * text action. A card edited after the link shows its new front text unless
 * the author set display text, which wins while the real text stays in the
 * tooltip. Card links count as outgoing links but are labelled by kind, so
 * they never mix into page in-degree. Over 50 card references the panel
 * shows a grouped count instead of rows.
 *
 * Pure: no storage.
 */
/**
 * The link type vocabulary (KNW-180). Declared here so this module stands on
 * its own; it matches LINK_TYPES in the link type module exactly.
 */
export type LinkType = 'related' | 'supports' | 'contradicts' | 'refines' | 'parent-of' | 'prereq'

export const REFERENCE_FRONT_LIMIT = 80
export const REFERENCE_GROUP_LIMIT = 50

export type TargetKind = 'page' | 'card'

export interface EntityLink {
  id: string
  sourceKind: TargetKind
  sourceId: string
  targetKind: TargetKind
  targetId: string
  type: LinkType
  context?: string
  displayText?: string
}

export interface EntityRef {
  targetKind: TargetKind
  targetId: string
  type: LinkType
  context?: string
  displayText?: string
}

/** The unique key is source, target kind and target id: the same numeric id in two kinds is two links. */
export function entityKey(link: EntityRef & { sourceId: string }): string {
  return `${link.sourceId}\u0000${link.targetKind}\u0000${link.targetId}`
}

export function sameEntityLink(a: EntityRef, b: EntityRef): boolean {
  return a.targetKind === b.targetKind && a.targetId === b.targetId
}

export type CardState =
  { kind: 'live'; front: string; tooltip: string } | { kind: 'removed'; action: 'create-from-text' }

/** Display text wins over an edited front; the real front stays in the tooltip either way. */
export function cardReference(card: { front: string } | null, displayText?: string): CardState {
  if (!card) return { kind: 'removed', action: 'create-from-text' }
  const front = displayText && displayText.trim() !== '' ? displayText.trim() : cut(card.front)
  return { kind: 'live', front, tooltip: card.front }
}

function cut(text: string): string {
  const chars = Array.from(text.trim())
  return chars.length <= REFERENCE_FRONT_LIMIT
    ? chars.join('')
    : `${chars.slice(0, REFERENCE_FRONT_LIMIT).join('').trimEnd()}\u2026`
}

/** References shown for one card, grouped over 50. */
export function referencingPages(
  links: readonly EntityLink[],
  cardId: string,
): { rows: EntityLink[]; grouped: number } {
  const rows = links.filter((l) => l.targetKind === 'card' && l.targetId === cardId)
  return rows.length > REFERENCE_GROUP_LIMIT
    ? { rows: [], grouped: rows.length }
    : { rows, grouped: 0 }
}

export interface OutgoingTally {
  pages: number
  cards: number
  /** Only page targets, so a card never lands in page in-degree. */
  pageTargets: string[]
}

export function outgoing(links: readonly EntityLink[], sourceId: string): OutgoingTally {
  const own = links.filter((l) => l.sourceId === sourceId)
  return {
    pages: own.filter((l) => l.targetKind === 'page').length,
    cards: own.filter((l) => l.targetKind === 'card').length,
    pageTargets: own.filter((l) => l.targetKind === 'page').map((l) => l.targetId),
  }
}
