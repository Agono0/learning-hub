/**
 * Duplicates on the shelf (spec 18.66 SHL-006 and SHL-008 case 5). Found by content hash, merged only when the
 * reader says so.
 */

export interface ShelfDocRow {
  id: string
  contentHash: string
  title: string
  addedAt: number
  annotationIds: readonly string[]
}

export interface DuplicateGroup {
  contentHash: string
  /** Oldest first, so the survivor suggestion is the one that has been there longest. */
  rows: ShelfDocRow[]
  annotationCount: number
}

/** Rule 1: same bytes, same hash. Rule 4: this only reports; nothing is merged here. */
export function findDuplicates(rows: readonly ShelfDocRow[]): DuplicateGroup[] {
  const byHash = new Map<string, ShelfDocRow[]>()
  for (const row of rows) {
    if (row.contentHash.trim() === '') continue
    const list = byHash.get(row.contentHash)
    if (list) list.push(row)
    else byHash.set(row.contentHash, [row])
  }
  return [...byHash.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([contentHash, list]) => {
      const ordered = [...list].sort((a, b) => a.addedAt - b.addedAt || a.id.localeCompare(b.id))
      const ids = new Set(ordered.flatMap((r) => r.annotationIds))
      return { contentHash, rows: ordered, annotationCount: ids.size }
    })
    .sort((a, b) => b.rows.length - a.rows.length || a.contentHash.localeCompare(b.contentHash))
}

export interface MergeResult {
  rows: ShelfDocRow[]
  survivorId: string
  /** Rule 2: every annotation from every copy, deduplicated by id. */
  annotationIds: string[]
  removedIds: string[]
}

/**
 * Rule 2 and SHL-008 case 5: merging keeps the annotations of every copy, so nothing a reader wrote is lost by
 * tidying the shelf. Rule 3: the caller shows the group and the survivor first; this runs after that review.
 */
export function mergeByHash(group: DuplicateGroup, survivorId: string): MergeResult {
  const survivor = group.rows.find((r) => r.id === survivorId)
  if (!survivor) throw new Error(`survivor ${survivorId} is not in this group`)
  const annotationIds = [...new Set(group.rows.flatMap((r) => r.annotationIds))]
  const removedIds = group.rows.filter((r) => r.id !== survivorId).map((r) => r.id)
  return { rows: [survivor], survivorId, annotationIds, removedIds }
}

/** Rule 3: what the review screen says before anything is merged. */
export function mergeSummary(group: DuplicateGroup): {
  key: string
  params: Record<string, string>
} {
  return {
    key: 'l6y.shelf.duplicates',
    params: { count: String(group.rows.length), annotations: String(group.annotationCount) },
  }
}
