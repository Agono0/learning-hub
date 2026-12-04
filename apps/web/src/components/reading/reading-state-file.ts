/**
 * The reading surface's device state as one file (slice S15, READ-5).
 *
 * A list export writes Markdown, which is what a person reads and cannot be read back: the order, the
 * due days, the saved views, the pins and the skips are all gone by the time a list is a document. So
 * the reader gets a second file, this one the state itself, and importing it on another device puts
 * the lists and the open tabs back as they were.
 *
 * Nothing here touches storage: the panel reads and writes the device, this module decides what a
 * valid file is. That split is what lets the round trip be tested without a browser.
 */
import type { ListsState } from './lists/use-lists'

export const READING_STATE_KIND = 'learning-hub.reading-state'
export const READING_STATE_VERSION = 1

export interface ReadingStateFile {
  kind: typeof READING_STATE_KIND
  version: number
  lists: ListsState
  /** The open tabs, as stored: validated only as far as JSON. */
  tabs: unknown
  /** The kept pairs, as stored. */
  pairs: unknown
}

export type ParseResult =
  | { ok: true; file: ReadingStateFile }
  | { ok: false; reason: 'json' | 'kind' | 'version' | 'shape' }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

const objectArray = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : []

function readJson(raw: string | null): unknown {
  if (raw === null) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

/** The file a reader downloads: the whole state, not the words a list would render. */
export function buildReadingStateFile(input: {
  lists: ListsState
  tabs: string | null
  pairs: string | null
}): string {
  const file: ReadingStateFile = {
    kind: READING_STATE_KIND,
    version: READING_STATE_VERSION,
    lists: {
      lists: input.lists.lists,
      due: input.lists.due,
      views: input.lists.views,
      pinned: [...input.lists.pinned],
      skipped: [...input.lists.skipped],
    },
    tabs: readJson(input.tabs),
    pairs: readJson(input.pairs),
  }
  return JSON.stringify(file, null, 2)
}

/**
 * A file the panel may overwrite this device with. Every check happens before anything is written: a
 * list with no id would render as a row nothing can open, so a file that holds one is refused whole
 * rather than half imported.
 */
export function parseReadingStateFile(text: string): ParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    return { ok: false, reason: 'json' }
  }
  if (!isRecord(parsed)) return { ok: false, reason: 'shape' }
  if (parsed.kind !== READING_STATE_KIND) return { ok: false, reason: 'kind' }
  if (parsed.version !== READING_STATE_VERSION) return { ok: false, reason: 'version' }
  const lists = parsed.lists
  if (!isRecord(lists)) return { ok: false, reason: 'shape' }
  const rows = lists.lists
  if (!Array.isArray(rows)) return { ok: false, reason: 'shape' }
  for (const row of rows) {
    if (!isRecord(row)) return { ok: false, reason: 'shape' }
    if (typeof row.id !== 'string' || row.id === '') return { ok: false, reason: 'shape' }
    if (typeof row.title !== 'string') return { ok: false, reason: 'shape' }
    if (!Array.isArray(row.items)) return { ok: false, reason: 'shape' }
  }
  return {
    ok: true,
    file: {
      kind: READING_STATE_KIND,
      version: READING_STATE_VERSION,
      lists: {
        lists: rows as unknown as ListsState['lists'],
        due: objectArray(lists.due) as unknown as ListsState['due'],
        views: objectArray(lists.views) as unknown as ListsState['views'],
        pinned: stringArray(lists.pinned),
        skipped: stringArray(lists.skipped),
      },
      tabs: parsed.tabs ?? null,
      pairs: parsed.pairs ?? null,
    },
  }
}
