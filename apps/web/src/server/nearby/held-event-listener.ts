/**
 * The held-event queue as a listener on the history-event stream (spec 26 LSYN-030).
 *
 * An event can name an item this device has not received. The queue holds it until the item
 * arrives; this module is what tells the queue that something arrived, and it does that by reading
 * the stream rather than by scanning tables.
 *
 * The rule that shapes every branch here: a gap must be visible. Three things can make a listener
 * lose its place: it has no stored cursor, its cursor is ahead of the stream (a restored database
 * puts the stream behind the listener), or the read fails. None of those may end with the listener
 * quietly resuming at the newest event, because a held event that never releases is exactly the
 * failure this stream exists to prevent. Each one is reported in `gap`, and the listener restarts
 * from the beginning of the stream where that is safe: replaying an event is a no-op (the queue
 * dedupes on event id), skipping one is not.
 */
import { HeldEventQueue, type SyncHistoryEvent } from '@learning-hub/core/local-sync/held-events'
import type { type LearningHubDB } from '@learning-hub/db/client'
import * as syncCursorsRepo from '@learning-hub/db/repos/sync-cursors'
import * as syncEventsRepo from '@learning-hub/db/repos/sync-events'

/** The listener name this queue keeps its cursor under. */
export const HELD_EVENTS_LISTENER = 'held-events'

export type HeldStreamGapReason =
  'cursor-missing' | 'cursor-ahead-of-stream' | 'unreadable-cursor' | 'read-failed'

export interface HeldStreamGap {
  reason: HeldStreamGapReason
  detail: string
  /** The cursor the listener held when the gap was found, when it had one. */
  fromCursor: string | null
}

export interface HeldStreamPollResult {
  /** Events that were held and whose item is now here, in display order. */
  released: SyncHistoryEvent[]
  /** Events whose item was already here when the page was read; applied without being held. */
  appliedNow: number
  /** What the queue is still waiting on. */
  stillHeld: number
  cursor: string | null
  pages: number
  gap: HeldStreamGap | null
}

export interface HeldStreamPollInput {
  queue: HeldEventQueue
  db?: LearningHubDB
  listener?: string
  limit?: number
  /** Safety bound on pages per poll; the caller polls again rather than reading the whole stream. */
  maxPages?: number
  at?: number
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** One bounded pass over the stream, holding what is not here and releasing what is. */
export function pollHeldEvents(input: HeldStreamPollInput): HeldStreamPollResult {
  const db = input.db
  const listener = input.listener ?? HELD_EVENTS_LISTENER
  const maxPages = Math.max(1, input.maxPages ?? 5)
  const at = input.at ?? Date.now()
  const isPresent = (table: string, id: string) =>
    syncEventsRepo.hasSyncSubject(table, id, db ? { db } : {})

  let cursor = syncCursorsRepo.readSyncCursor(listener, db ? { db } : {})
  const newest = syncEventsRepo.newestSyncEventSeq(db ? { db } : {})
  let gap: HeldStreamGap | null = null

  // No stored position while the stream already holds history: say so. Starting at the beginning
  // replays events (the queue dedupes them) but never skips one.
  if (cursor === null && newest > 0) {
    gap = {
      reason: 'cursor-missing',
      detail: `listener "${listener}" has no cursor but the stream holds ${newest} event(s); reading from the start so nothing is skipped`,
      fromCursor: null,
    }
  }

  const released: SyncHistoryEvent[] = []
  let appliedNow = 0
  let pages = 0
  let restarted = false

  while (pages < maxPages) {
    let page
    try {
      page = syncEventsRepo.readSyncEvents({ cursor, limit: input.limit, ...(db ? { db } : {}) })
    } catch (err) {
      const message = describe(err)
      const ahead = /past the newest/.test(message)
      const malformed = /malformed|out of range/.test(message)
      if ((ahead || malformed) && !restarted) {
        // The listener and the stream disagree about where it is. Report it, then read from the
        // start rather than from the newest row: replay is safe, a skip is not.
        gap = {
          reason: ahead ? 'cursor-ahead-of-stream' : 'unreadable-cursor',
          detail: `${message}; restarting from the start of the stream`,
          fromCursor: cursor,
        }
        restarted = true
        cursor = null
        syncCursorsRepo.clearSyncCursor(listener, db ? { db } : {})
        continue
      }
      gap = { reason: 'read-failed', detail: message, fromCursor: cursor }
      break
    }

    pages += 1
    const present = new Set<string>()
    for (const row of page.events) {
      if (isPresent(row.subjectTable, row.subjectId)) {
        present.add(row.subjectId)
        appliedNow += 1
        continue
      }
      input.queue.hold({
        id: row.id,
        itemId: row.subjectId,
        hlc: row.hlc,
        payload: { table: row.subjectTable, kind: row.kind, changed: JSON.parse(row.changed) },
      })
    }
    // Anything held by an earlier poll whose item is in this page is now applicable.
    released.push(...input.queue.drain(present))

    cursor = page.nextCursor
    syncCursorsRepo.writeSyncCursor(listener, cursor, at, db ? { db } : {})
    if (!page.hasMore) break
  }

  return { released, appliedNow, stillHeld: input.queue.size, cursor, pages, gap }
}
