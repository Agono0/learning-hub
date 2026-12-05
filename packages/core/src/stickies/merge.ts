/**
 * Sticky sync and merge (COL-1014). A sticky is a record keyed by id; each field merges by last writer.
 */

export const STICKY_FIELDS = ['text', 'colorIndex', 'position', 'resolved'] as const
export type StickyField = (typeof STICKY_FIELDS)[number]

export interface FieldValue {
  value: string | number | boolean
  at: number
  author: string
}

export type StickyRecord = {
  id: string
  pageId: string
  fields: Partial<Record<StickyField, FieldValue>>
}

/** Per field, the later write wins. A tie goes to the larger author id, then the larger value. */
export function mergeRecords(a: StickyRecord, b: StickyRecord): StickyRecord {
  if (a.id !== b.id) throw new Error('merge needs the same sticky id')
  const fields: StickyRecord['fields'] = { ...a.fields }
  for (const key of STICKY_FIELDS) {
    const left = a.fields[key]
    const right = b.fields[key]
    if (!right) continue
    if (!left) {
      fields[key] = right
      continue
    }
    fields[key] = pickField(left, right)
  }
  return { id: a.id, pageId: a.pageId, fields }
}

function pickField(left: FieldValue, right: FieldValue): FieldValue {
  if (left.at !== right.at) return left.at > right.at ? left : right
  if (left.author !== right.author) return left.author > right.author ? left : right
  return String(left.value) >= String(right.value) ? left : right
}

/** The payload carries changed fields only. */
export function changedFields(before: StickyRecord, after: StickyRecord): Partial<Record<StickyField, FieldValue>> {
  const out: Partial<Record<StickyField, FieldValue>> = {}
  for (const key of STICKY_FIELDS) {
    const next = after.fields[key]
    if (!next) continue
    const prev = before.fields[key]
    if (!prev || prev.value !== next.value || prev.at !== next.at) out[key] = next
  }
  return out
}

export interface PendingSticky {
  stickyId: string
  blockId: string
}

/** A sticky on a block the device does not know yet waits until the block arrives. */
export function splitByKnownBlocks(
  pending: readonly PendingSticky[],
  knownBlockIds: ReadonlySet<string>,
): { ready: PendingSticky[]; waiting: PendingSticky[] } {
  const ready: PendingSticky[] = []
  const waiting: PendingSticky[] = []
  for (const p of pending) (knownBlockIds.has(p.blockId) ? ready : waiting).push(p)
  return { ready, waiting }
}
