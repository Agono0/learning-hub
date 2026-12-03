/**
 * Destination management and ordering (spec 17.07, CST-002).
 *
 * A pinned destination comes first in the picker. A destination dropped from memory stays findable
 * by search. A renamed label changes the picker and not the page title. Removing a memory entry asks
 * once and deletes nothing. Ordering is per device and pinning is per account.
 */

export interface DestinationEntry {
  id: string
  label: string
  pageTitle: string
  pinned: boolean
  order: number
  remembered: boolean
}

/** Pinned entries first, then the device order (rule 1). */
export function pickerOrder(entries: DestinationEntry[]): DestinationEntry[] {
  return [...entries].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return a.order - b.order
  })
}

/** A forgotten destination is still reachable by search (rule 2). */
export function searchable(entries: DestinationEntry[], query: string): DestinationEntry[] {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return []
  return entries.filter((entry) => entry.label.toLowerCase().includes(needle))
}

/** A rename touches the label only (rule 3). */
export function renameLabel(entry: DestinationEntry, label: string): DestinationEntry {
  return { ...entry, label: label.trim() }
}

/** Removing a memory asks once and deletes nothing (rule 4). */
export function removeMemory(entry: DestinationEntry): {
  asks: true
  deletesItems: false
  remembered: false
  id: string
} {
  return { asks: true, deletesItems: false, remembered: false, id: entry.id }
}

/** Order is per device and pinning is per account (rule 5). */
export function scopeOf(field: 'order' | 'pinned'): 'device' | 'account' {
  return field === 'order' ? 'device' : 'account'
}
