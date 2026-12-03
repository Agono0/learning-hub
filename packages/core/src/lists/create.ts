/**
 * Creating a reading list (spec 18/50 RLE-001).
 *
 * A list is a title, an optional note, and documents in an order the reader chose. A document can be in many lists at
 * once and nothing is copied when it is added, so a list is a way of looking at the library rather than a second copy
 * of it. Reordering moves one entry and leaves the rest of the order alone, and two devices that edited the same list
 * keep the later edit whole rather than interleaving two orders.
 */

export interface ListItem {
  docId: string
  /** A line the reader wrote about this document in this list, not about the document itself. */
  note: string
}

export interface ReadingList {
  id: string
  title: string
  notes: string
  items: ListItem[]
  /** ISO instant of the last change, for the local and synced case. */
  updatedAt: string
}

export function createList(id: string, title: string, notes = '', at = new Date()): ReadingList {
  return { id, title: title.trim(), notes: notes.trim(), items: [], updatedAt: at.toISOString() }
}

/** Adding a document that is already in the list is a no-op, not a second row. */
export function addItem(list: ReadingList, docId: string, at = new Date()): ReadingList {
  if (list.items.some((item) => item.docId === docId)) return list
  return { ...list, items: [...list.items, { docId, note: '' }], updatedAt: at.toISOString() }
}

export function removeItem(list: ReadingList, docId: string, at = new Date()): ReadingList {
  return {
    ...list,
    items: list.items.filter((item) => item.docId !== docId),
    updatedAt: at.toISOString(),
  }
}

/** Moves one entry to a position; the rest keep their relative order. */
export function reorder(
  list: ReadingList,
  docId: string,
  toIndex: number,
  at = new Date(),
): ReadingList {
  const index = list.items.findIndex((item) => item.docId === docId)
  if (index < 0) return list
  const without = list.items.filter((item) => item.docId !== docId)
  const target = Math.max(0, Math.min(without.length, Math.trunc(toIndex)))
  return {
    ...list,
    items: [...without.slice(0, target), list.items[index]!, ...without.slice(target)],
    updatedAt: at.toISOString(),
  }
}

/** The note for one document in this list; an emptied note is stored as an empty string, never as null. */
export function setItemNote(
  list: ReadingList,
  docId: string,
  note: string,
  at = new Date(),
): ReadingList {
  return {
    ...list,
    items: list.items.map((item) =>
      item.docId === docId ? { ...item, note: note.replace(/\s+/g, ' ').trim() } : item,
    ),
    updatedAt: at.toISOString(),
  }
}

/** The lists a document is in. A document belongs to as many as the reader put it in. */
export function listsWithDoc(lists: readonly ReadingList[], docId: string): string[] {
  return lists
    .filter((list) => list.items.some((item) => item.docId === docId))
    .map((list) => list.id)
}

/** Two devices: the later list wins whole. An order is one value, and interleaving two orders invents a third. */
export function mergeLists(local: ReadingList, remote: ReadingList): ReadingList {
  return remote.updatedAt > local.updatedAt ? remote : local
}
