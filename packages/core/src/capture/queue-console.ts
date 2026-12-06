/**
 * The queue and failure console (spec 17.07, CST-007).
 *
 * Each row shows kind, size, capture time, attempts and the error code in plain words. Retry works
 * per item and per selection up to fifty. Discard removes the item and says nothing was saved. A
 * parked item explains why retrying will not help, and the console never shows content.
 */

import { QUEUE_POISON_ATTEMPTS } from './queue-durability'
import type { OutboxItem } from './capture-outbox'

export const CONSOLE_SELECTION_MAX = 50

export interface ConsoleItem {
  id: string
  kind: string
  byteSize: number
  capturedAt: number
  attempts: number
  code: string | null
  state: 'pending' | 'parked' | 'failed'
}

/**
 * The last segment of the path an item was queued for, which is the kind a row shows. A capture
 * queued for `/api/capture/quick` is a `quick`; nothing here guesses at content.
 */
function kindOfPath(path: string): string {
  const parts = path.split('?')[0].split('/').filter(Boolean)
  return parts.length === 0 ? 'capture' : parts[parts.length - 1]
}

/** The size of what is queued, in bytes of its JSON body. */
function byteSizeOf(body: unknown): number {
  const text = JSON.stringify(body ?? null)
  return new TextEncoder().encode(text).length
}

/**
 * One queued capture as the console shows it. The queue's own states become the console's: anything
 * not failed is pending, a failure is failed until it has burned every try the queue allows, and
 * after that it is parked, which is the queue's own poison threshold rather than a second number
 * invented here. Nothing about the body is copied out except its size (rules 1 and 5).
 */
export function consoleItemFromOutbox(item: OutboxItem): ConsoleItem {
  const state =
    item.state !== 'failed' ? 'pending' : item.tries >= QUEUE_POISON_ATTEMPTS ? 'parked' : 'failed'
  return {
    id: item.clientId,
    kind: kindOfPath(item.path),
    byteSize: byteSizeOf(item.body),
    capturedAt: item.queuedAt,
    attempts: item.tries,
    code: item.code ?? null,
    state,
  }
}

/** A row with plain words for the code and no content (rules 1 and 5). */
export function consoleRow(item: ConsoleItem): {
  id: string
  kind: string
  byteSize: number
  capturedAt: number
  attempts: number
  words: string
  content: null
} {
  return {
    id: item.id,
    kind: item.kind,
    byteSize: item.byteSize,
    capturedAt: item.capturedAt,
    attempts: item.attempts,
    words: item.code === null ? 'capture.console.noError' : `capture.console.code.${item.code}`,
    content: null,
  }
}

/** Retry per item or per selection, and a selection stops at fifty (rule 2). */
export function retrySelection(ids: string[]): { retry: string[]; refused: number } {
  if (ids.length <= CONSOLE_SELECTION_MAX) return { retry: [...ids], refused: 0 }
  return { retry: ids.slice(0, CONSOLE_SELECTION_MAX), refused: ids.length - CONSOLE_SELECTION_MAX }
}

/** Discard removes the item and says nothing was saved (rule 3). */
export function discard(id: string): { removed: string; nothingSaved: true; template: string } {
  return { removed: id, nothingSaved: true, template: 'capture.console.discarded' }
}

/** The outbox fields the console reads. Structural, so the store needs no import here. */
export interface ConsoleOutboxShape {
  clientId: string
  path: string
  body: unknown
  queuedAt: number
  tries: number
  state: 'waiting' | 'sending' | 'failed'
  lastReason?: string | null
}

/** The reason a failed send left behind, as a code the catalog has plain words for. */
const OUTBOX_REASON_CODES: Record<string, string> = {
  offline_or_server_error: 'offline',
  rejected: 'validation',
  too_large: 'tooLarge',
}

/** The kind a capture path stands for: the last segment, so `/api/hud/capture` reads `capture`. */
function consoleKind(path: string): string {
  return path.split('/').filter(Boolean).pop() ?? 'capture'
}

/** The body's size in bytes. The size is all the console ever learns about the body. */
function consoleByteSize(body: unknown): number {
  try {
    return JSON.stringify(body)?.length ?? 0
  } catch {
    return 0
  }
}

/**
 * One outbox row as a console item: kind from the path, size from the body, capture time from
 * `queuedAt`, attempts from `tries`, the code from the last send outcome. A `failed` row at the
 * poison count is `parked`: it failed five times, so a retry changes nothing until the person
 * asks, and the row says why.
 */
export function outboxConsoleItem(item: ConsoleOutboxShape): ConsoleItem {
  const code =
    item.lastReason === null || item.lastReason === undefined
      ? null
      : (OUTBOX_REASON_CODES[item.lastReason] ?? 'unknown')
  return {
    id: item.clientId,
    kind: consoleKind(item.path),
    byteSize: consoleByteSize(item.body),
    capturedAt: item.queuedAt,
    attempts: item.tries,
    code,
    state:
      item.state !== 'failed'
        ? 'pending'
        : item.tries >= QUEUE_POISON_ATTEMPTS
          ? 'parked'
          : 'failed',
  }
}

/** A parked item says why a retry will not help (rule 4). */
export function parkedReason(item: ConsoleItem): { parked: boolean; reason: string | null } {
  if (item.state !== 'parked') return { parked: false, reason: null }
  return {
    parked: true,
    reason: item.code === null ? 'capture.console.parked' : `capture.console.parked.${item.code}`,
  }
}
