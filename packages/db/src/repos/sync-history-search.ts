/**
 * Finding something in the sync history (spec 26 LSYN-030, folder 15 observability).
 *
 * The history is small by design (retention trims it), but "small" still means hundreds of rows, and
 * the only way to look at them was newest-first. That answers "what happened lately" and nothing
 * else. A person asking "did the note about the lease ever sync" had no way to ask.
 *
 * This is a bounded search, not a query language:
 * - It matches substrings, case-insensitively, over the columns that mean something to a person:
 *   a table name, a row id, a kind for events; a peer, a state and an error code for sessions.
 * - It never returns an unbounded page: `limit` is capped, and `nextCursor` is an offset a caller can
 *   pass back. An empty query is an error, because "match everything" is what the plain list is for.
 * - It searches this device's own history only. Nothing here reads a peer's data.
 */
import { desc } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncEvents, syncSessions } from '../schema'

type Opts = { db?: LearningHubDB }

export const HISTORY_SEARCH_LIMIT = 100

export type HistoryMatch =
  | {
      kind: 'event'
      seq: number
      id: string
      subjectTable: string
      subjectId: string
      at: number
    }
  | {
      kind: 'session'
      id: string
      peerId: string
      state: 'done' | 'failed'
      endedAt: number
      lastErrorCode: string | null
    }

export interface HistorySearchOptions extends Opts {
  query: string
  /** Which side to search. `all` is the default. */
  scope?: 'events' | 'sessions' | 'all'
  limit?: number
  /** Opaque offset cursor from a previous page. */
  cursor?: string | null
}

export interface HistorySearchResult {
  matches: HistoryMatch[]
  nextCursor: string | null
  /** How many rows the search looked at, so a caller can see the page was bounded. */
  scanned: number
}

export function formatHistoryCursor(offset: number): string {
  return `at:${offset}`
}

export function parseHistoryCursor(cursor: string): number {
  const match = /^at:(\d+)$/.exec(cursor)
  if (!match) throw new Error(`history cursor is not valid: ${cursor}`)
  return Number(match[1])
}

function contains(haystack: string | null | undefined, needle: string): boolean {
  return typeof haystack === 'string' && haystack.toLowerCase().includes(needle)
}

/** Substring search over the event and session histories, newest first. */
export function searchSyncHistory(options: HistorySearchOptions): HistorySearchResult {
  const db = options.db ?? getDb()
  const needle = options.query.trim().toLowerCase()
  if (needle.length === 0) throw new Error('history search needs a query')
  const scope = options.scope ?? 'all'
  const limit = Math.max(1, Math.min(options.limit ?? 50, HISTORY_SEARCH_LIMIT))
  const offset = options.cursor ? parseHistoryCursor(options.cursor) : 0

  const matches: HistoryMatch[] = []
  let scanned = 0

  if (scope !== 'sessions') {
    const rows = db.select().from(syncEvents).orderBy(desc(syncEvents.seq)).all()
    for (const row of rows) {
      scanned += 1
      if (
        contains(row.subjectTable, needle) ||
        contains(row.subjectId, needle) ||
        contains(row.kind, needle) ||
        contains(row.peerId, needle)
      ) {
        matches.push({
          kind: 'event',
          seq: row.seq,
          id: row.id,
          subjectTable: row.subjectTable,
          subjectId: row.subjectId,
          at: row.at,
        })
      }
    }
  }

  if (scope !== 'events') {
    const rows = db.select().from(syncSessions).orderBy(desc(syncSessions.endedAt)).all()
    for (const row of rows) {
      scanned += 1
      if (
        contains(row.peerId, needle) ||
        contains(row.state, needle) ||
        contains(row.lastErrorCode, needle) ||
        contains(row.id, needle)
      ) {
        matches.push({
          kind: 'session',
          id: row.id,
          peerId: row.peerId,
          state: row.state,
          endedAt: row.endedAt,
          lastErrorCode: row.lastErrorCode,
        })
      }
    }
  }

  matches.sort(
    (a, b) => (a.kind === 'event' ? a.at : a.endedAt) - (b.kind === 'event' ? b.at : b.endedAt),
  )
  matches.reverse()

  const page = matches.slice(offset, offset + limit)
  const nextOffset = offset + page.length
  return {
    matches: page,
    nextCursor: nextOffset < matches.length ? formatHistoryCursor(nextOffset) : null,
    scanned,
  }
}
