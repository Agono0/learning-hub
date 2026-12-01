/**
 * Manual collections (spec 05 KNW-520, KNW-521): a named, ordered list of pages. Pure rules only;
 * storage lives in the db package. A collection never owns its pages, so nothing here deletes one.
 */

export const COLLECTION_NAME_MAX = 80
export const COLLECTION_DESCRIPTION_MAX = 300
export const COLLECTION_ICON_MAX = 16
export const COLLECTION_ITEM_MAX = 2000

export interface CollectionInput {
  name: string
  icon: string | null
  description: string
}

export type CollectionProblem =
  'name-empty' | 'name-too-long' | 'description-too-long' | 'icon-too-long'

/** The key a name is compared by: trimmed, single-spaced, case folded. Names are unique per owner by this key. */
export function collectionNameKey(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US')
}

/** Check and tidy the writable fields (rules 1 and 7). Returns the clean input or the first problem. */
export function normalizeCollectionInput(raw: {
  name: string
  icon?: string | null
  description?: string | null
}): { ok: true; value: CollectionInput } | { ok: false; problem: CollectionProblem } {
  const name = raw.name.normalize('NFC').trim().replace(/\s+/g, ' ')
  if (name.length === 0) return { ok: false, problem: 'name-empty' }
  if ([...name].length > COLLECTION_NAME_MAX) return { ok: false, problem: 'name-too-long' }
  const description = (raw.description ?? '').trim()
  if ([...description].length > COLLECTION_DESCRIPTION_MAX) {
    return { ok: false, problem: 'description-too-long' }
  }
  const icon = raw.icon?.trim() ? raw.icon.trim() : null
  if (icon !== null && [...icon].length > COLLECTION_ICON_MAX) {
    return { ok: false, problem: 'icon-too-long' }
  }
  return { ok: true, value: { name, icon, description } }
}

/** Add a page at the end. A page already present moves nothing (rule 5). */
export function addToCollection(
  order: readonly string[],
  pageId: string,
): { order: string[]; added: boolean; full: boolean } {
  if (order.includes(pageId)) return { order: [...order], added: false, full: false }
  if (order.length >= COLLECTION_ITEM_MAX) return { order: [...order], added: false, full: true }
  return { order: [...order, pageId], added: true, full: false }
}

/** Move one page to `toIndex` (clamped) and keep every other page in its relative order. Null when the page is not in the list. */
export function moveInCollection(
  order: readonly string[],
  pageId: string,
  toIndex: number,
): string[] | null {
  const from = order.indexOf(pageId)
  if (from < 0) return null
  const rest = order.filter((id) => id !== pageId)
  const at = Math.max(0, Math.min(rest.length, Math.trunc(toIndex)))
  rest.splice(at, 0, pageId)
  return rest
}

/** Apply a full new order. It must be a permutation of the current one (no page added, dropped or repeated). */
export function applyCollectionOrder(
  order: readonly string[],
  next: readonly string[],
): string[] | null {
  if (next.length !== order.length) return null
  const want = new Set(order)
  const seen = new Set<string>()
  for (const id of next) {
    if (!want.has(id) || seen.has(id)) return null
    seen.add(id)
  }
  return [...next]
}

export interface CollectionPageFact {
  id: string
  title: string
  /** Moved to the trash: shown dimmed, restorable (rule 2). */
  trashed: boolean
  /** The viewer may open it. A page they cannot read never shows its title (rules 1 and 7). */
  readable: boolean
}

export interface CollectionRow {
  pageId: string
  title: string
  position: number
  trashed: boolean
}

export interface CollectionView {
  rows: CollectionRow[]
  /** Pages the viewer cannot read, counted as one line and never named. */
  hiddenCount: number
  /** Pages whose row no longer exists (purged). The owner can clean these up (rules 3, 5). */
  removed: string[]
}

/**
 * Build what a viewer sees, in stored order. `facts` holds one entry per page that still exists;
 * an id with no fact was purged. Order of the rows that stay is the stored order (rule 8).
 */
export function viewCollection(
  order: readonly string[],
  facts: ReadonlyMap<string, CollectionPageFact>,
): CollectionView {
  const rows: CollectionRow[] = []
  const removed: string[] = []
  let hiddenCount = 0
  order.forEach((pageId, position) => {
    const fact = facts.get(pageId)
    if (!fact) {
      removed.push(pageId)
      return
    }
    if (!fact.readable) {
      hiddenCount += 1
      return
    }
    rows.push({ pageId, title: fact.title, position, trashed: fact.trashed })
  })
  return { rows, hiddenCount, removed }
}
