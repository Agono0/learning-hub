/**
 * The reading inbox (spec 18/06 RWF-009, 18/04 RDG-007).
 *
 * Anything can be saved to read later with an optional reason, and the queue sorts by reason so the
 * things saved "for this week" are cleared first. The four reasons are a fixed list rather than
 * editable tags: a queue whose groups change per account cannot be sorted predictably, and the point
 * of the list is that the same four groups mean the same thing on every device.
 *
 * An item with no reason sorts last, and clearing a reason keeps the item in the queue. That is the
 * whole difference between this and a folder: the queue is ordered by what you meant to do, and
 * losing the intention is not the same as losing the link.
 *
 * Everything here is pure. The row shape the server returns is the only input, so the screen owns no
 * ordering rule and the rules are tested without a browser.
 */

/** The four reasons, in the order the queue groups them (RWF-009 rule 1). */
export const READING_REASONS = ['this_week', 'reference', 'course', 'fun'] as const

export type ReadingReason = (typeof READING_REASONS)[number]

/** A queue item's reason: one of the four, or none at all (rule 3). */
export type QueueReason = ReadingReason | null

/** The most items one queue read returns, so a 10k-bookmark import cannot try to be one screen. */
export const MAX_QUEUE_ITEMS = 2000

/** The rank a reason-less item gets: after every named reason (rule 3). */
const NO_REASON_RANK = READING_REASONS.length

/** One row of the reading queue, as the API returns it. */
export interface ReadingQueueItem {
  id: number
  title: string
  /** The address saved, when the item is a link that has not been opened as a source yet. */
  url: string | null
  /** The reading source this item points at, once it has been opened. */
  sourceId: number | null
  reason: QueueReason
  /** ISO timestamp the item was saved. */
  addedAt: string
  /** ISO timestamp the item was marked read, or null while it is still waiting. */
  readAt: string | null
  /** The bookmarks folder the item came from, kept for display only. */
  folder?: string | null
}

/** What a caller hands over when saving something to read later. */
export interface QueueDraft {
  title: string
  url?: string | null
  sourceId?: number | null
  reason?: QueueReason
  folder?: string | null
  addedAt?: string
}

/** Rule 1: is this one of the four reasons? */
export function isReadingReason(value: unknown): value is ReadingReason {
  return typeof value === 'string' && (READING_REASONS as readonly string[]).includes(value)
}

/**
 * Rule 1 and rule 3: anything that is not one of the four reasons becomes no reason, rather than an
 * error. An unknown string from an older client or a hand-edited row is a queue item with no group,
 * not a lost item.
 */
export function normalizeReason(value: unknown): QueueReason {
  if (value === null || value === undefined || value === '') return null
  return isReadingReason(value) ? value : null
}

/** The group's position in the queue: this week, reference, course, fun, then everything else. */
export function reasonRank(reason: QueueReason): number {
  if (reason === null) return NO_REASON_RANK
  const index = READING_REASONS.indexOf(reason)
  return index === -1 ? NO_REASON_RANK : index
}

/** The message key for a reason's label, or the "no reason" label (rule 4). */
export function reasonLabelKey(reason: QueueReason): string {
  return reason === null ? 'l18.inbox.reason.none' : `l18.inbox.reason.${reason}`
}

/** The message key for a reason's one-line hint. */
export function reasonHintKey(reason: QueueReason): string {
  return reason === null ? 'l18.inbox.reason.noneHint' : `l18.inbox.reason.${reason}Hint`
}

/**
 * Rules 1-3: group by reason, and inside a group the oldest save comes first. `addedAt` is compared
 * as a string because every writer stores ISO-8601; an unparsable date falls back to the row id so the
 * order stays stable instead of depending on the engine's sort.
 */
export function sortReadingQueue(
  items: readonly ReadingQueueItem[],
  now: Date = new Date(),
): ReadingQueueItem[] {
  void now
  return [...items].sort((a, b) => {
    const byReason = reasonRank(a.reason) - reasonRank(b.reason)
    if (byReason !== 0) return byReason
    if (a.addedAt !== b.addedAt) return a.addedAt < b.addedAt ? -1 : 1
    return a.id - b.id
  })
}

export interface ReasonCounts {
  total: number
  unread: number
  byReason: Record<ReadingReason, number>
  none: number
}

/** Rule 4: the count per reason, plus the totals the queue header shows. */
export function reasonCounts(items: readonly ReadingQueueItem[]): ReasonCounts {
  const byReason = { this_week: 0, reference: 0, course: 0, fun: 0 } as Record<
    ReadingReason,
    number
  >
  let none = 0
  let unread = 0
  for (const item of items) {
    if (item.reason === null) none += 1
    else byReason[item.reason] += 1
    if (item.readAt === null) unread += 1
  }
  return { total: items.length, unread, byReason, none }
}

/** Rule 5: clearing a reason keeps the item, it only loses its group. */
export function clearReason(item: ReadingQueueItem): ReadingQueueItem {
  return { ...item, reason: null }
}

/** Set or replace an item's reason (rule 1). */
export function setReason(item: ReadingQueueItem, reason: QueueReason): ReadingQueueItem {
  return { ...item, reason: normalizeReason(reason) }
}

/**
 * Rule 5's other half: a cleared reason is still an item, so the count of reasons never decides
 * whether something is in the queue.
 */
export function isQueued(item: ReadingQueueItem): boolean {
  return item.readAt === null
}

/**
 * The identity used to spot the same page twice: a normalized URL when there is one, the source id
 * when the item points at a source, and the lowercased title as the last resort. Two rows that share
 * a key are the same thing to read.
 */
export function queueKey(item: {
  url?: string | null
  sourceId?: number | null
  title: string
}): string {
  if (item.url && item.url.trim() !== '') return `url:${item.url.trim()}`
  if (typeof item.sourceId === 'number' && item.sourceId > 0) return `source:${item.sourceId}`
  return `title:${item.title.trim().toLowerCase()}`
}

/** Drop later duplicates, keeping the first save (and therefore its reason and date). */
export function dedupeQueue(items: readonly ReadingQueueItem[]): ReadingQueueItem[] {
  const seen = new Set<string>()
  const out: ReadingQueueItem[] = []
  for (const item of items) {
    const key = queueKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

export interface AddResult {
  queue: ReadingQueueItem[]
  /** The row that now carries the draft: the new one, or the existing duplicate; null when full. */
  item: ReadingQueueItem | null
  duplicate: boolean
  /** True when the queue was already at its cap and nothing was added. */
  full: boolean
}

/**
 * Save something to read later. A draft whose key is already in the queue is not saved twice: the
 * existing row comes back, and a reason the person picked now fills an empty one rather than being
 * dropped (saving the same link again with "this week" is a real intention).
 */
export function addToQueue(
  queue: readonly ReadingQueueItem[],
  draft: QueueDraft,
  opts: { nextId?: number; now?: Date; cap?: number } = {},
): AddResult {
  const title = draft.title.trim()
  const reason = normalizeReason(draft.reason)
  const key = queueKey({ url: draft.url, sourceId: draft.sourceId, title })
  const existing = queue.find((item) => queueKey(item) === key)
  if (existing) {
    if (existing.reason === null && reason !== null) {
      const updated = setReason(existing, reason)
      return {
        queue: queue.map((item) => (item.id === existing.id ? updated : item)),
        item: updated,
        duplicate: true,
        full: false,
      }
    }
    return { queue: [...queue], item: existing, duplicate: true, full: false }
  }
  const cap = opts.cap ?? MAX_QUEUE_ITEMS
  if (queue.length >= cap) {
    return { queue: [...queue], item: null, duplicate: false, full: true }
  }
  const nextId = opts.nextId ?? queue.reduce((max, item) => Math.max(max, item.id), 0) + 1
  const item: ReadingQueueItem = {
    id: nextId,
    title: title === '' ? (draft.url ?? '') : title,
    url: draft.url ?? null,
    sourceId: draft.sourceId ?? null,
    reason,
    addedAt: draft.addedAt ?? (opts.now ?? new Date()).toISOString(),
    readAt: null,
    folder: draft.folder ?? null,
  }
  return { queue: [...queue, item], item, duplicate: false, full: false }
}

/** Remove one item by id; an unknown id leaves the queue as it was. */
export function removeFromQueue(
  queue: readonly ReadingQueueItem[],
  id: number,
): ReadingQueueItem[] {
  return queue.filter((item) => item.id !== id)
}

/** Mark an item read. Reading it does not delete it, and the reason stays for the record. */
export function markRead(
  queue: readonly ReadingQueueItem[],
  id: number,
  at: Date = new Date(),
): ReadingQueueItem[] {
  return queue.map((item) => (item.id === id ? { ...item, readAt: at.toISOString() } : item))
}

/**
 * What "continue reading" opens: the first unread item in queue order, or null when the queue is
 * clear. It is the same order the list shows, so the button never jumps past something visible.
 */
export function nextUnread(items: readonly ReadingQueueItem[]): ReadingQueueItem | null {
  for (const item of sortReadingQueue(items)) if (item.readAt === null) return item
  return null
}

/**
 * The empty state is not "0 items": it distinguishes an empty queue from a queue where everything has
 * been read, because those two ask for different actions.
 */
export function queueState(items: readonly ReadingQueueItem[]): 'empty' | 'read' | 'waiting' {
  if (items.length === 0) return 'empty'
  return items.every((item) => item.readAt !== null) ? 'read' : 'waiting'
}
