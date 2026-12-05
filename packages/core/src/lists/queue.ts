/**
 * The next up queue (spec 18/50 RLE-004).
 *
 * The queue is ordered by due day, then by the order of the list the reading is in. A pinned reading comes first
 * whatever its date, because pinning is the reader overriding the order on purpose. A skipped reading is out of this
 * queue only; it is not marked read and it is not removed from its list. Every row carries the reason it is there, so
 * the order is explainable rather than mysterious.
 */

import type { ReadingList } from './create'
import { dueFor, type DueEntry } from './due'

export const QUEUE_LIMIT = 5

export interface QueueItem {
  listId: string
  docId: string
  listTitle: string
  dayKey: string | null
  pinned: boolean
  reason: { key: string; dayKey?: string; listTitle?: string }
}

export interface QueueOptions {
  due?: readonly DueEntry[]
  pinned?: readonly string[]
  skipped?: readonly string[]
  limit?: number
}

export function nextUp(lists: readonly ReadingList[], options: QueueOptions = {}): QueueItem[] {
  const pinned = new Set(options.pinned ?? [])
  const skipped = new Set(options.skipped ?? [])
  const items: QueueItem[] = []
  lists.forEach((list) => {
    list.items.forEach((item) => {
      if (skipped.has(item.docId)) return
      const dayKey = dueFor(options.due ?? [], list.id, item.docId)
      const isPinned = pinned.has(item.docId)
      items.push({
        listId: list.id,
        docId: item.docId,
        listTitle: list.title,
        dayKey,
        pinned: isPinned,
        reason: isPinned
          ? { key: 'l6.lists.reasonPinned' }
          : dayKey !== null
            ? { key: 'l6.lists.reasonDue', dayKey }
            : { key: 'l6.lists.reasonOrder', listTitle: list.title },
      })
    })
  })
  const order = new Map(
    lists.flatMap((list, listIndex) =>
      list.items.map((item, i) => [`${list.id}:${item.docId}`, listIndex * 1000 + i] as const),
    ),
  )
  items.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    if (a.dayKey !== b.dayKey) {
      if (a.dayKey === null) return 1
      if (b.dayKey === null) return -1
      return a.dayKey < b.dayKey ? -1 : 1
    }
    return (order.get(`${a.listId}:${a.docId}`) ?? 0) - (order.get(`${b.listId}:${b.docId}`) ?? 0)
  })
  return items.slice(0, options.limit ?? QUEUE_LIMIT)
}
