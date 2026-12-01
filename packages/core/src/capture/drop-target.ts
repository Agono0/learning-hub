/**
 * Desktop drop and tray capture (spec 17.03, SHR-005).
 *
 * The window accepts a drop, the tray offers a clipboard capture, and both end up as one inbox item.
 * The drop arrives before the web layer is ready often enough that it needs a queue: at most 20
 * payloads, held in the shell and sent once the page says it is ready, and dropped with a notice if
 * the page takes longer than 60 seconds (rule 7).
 */

import type { ShareKind } from './share-payload'

export const DROP_MAX_FILES = 20
export const DROP_QUEUE_MAX = 20
export const DROP_QUEUE_TTL_MS = 60_000

export type DropPayload =
  | { kind: 'text'; text: string }
  | { kind: 'url'; url: string }
  | { kind: 'files'; files: string[] }

export type DropOutcome =
  | { kind: 'item'; itemKind: ShareKind; body: string }
  | { kind: 'refuse'; reason: 'empty' | 'too-many-files' | 'unsupported' }

/**
 * Route one drop. A url becomes a link, text becomes text, files become a file item up to 20 per
 * drop (rule 6), and anything else is refused with a named reason rather than dropped silently.
 */
export function routeDrop(payload: DropPayload): DropOutcome {
  if (payload.kind === 'url') {
    const url = payload.url.trim()
    if (url.length === 0) return { kind: 'refuse', reason: 'empty' }
    return { kind: 'item', itemKind: 'link', body: url }
  }
  if (payload.kind === 'text') {
    const text = payload.text.trim()
    if (text.length === 0) return { kind: 'refuse', reason: 'empty' }
    const lone = /^https?:\/\/\S+$/i.test(text)
    return { kind: 'item', itemKind: lone ? 'link' : 'text', body: text }
  }
  const files = payload.files.filter((file) => file.trim().length > 0)
  if (files.length === 0) return { kind: 'refuse', reason: 'empty' }
  if (files.length > DROP_MAX_FILES) return { kind: 'refuse', reason: 'too-many-files' }
  return { kind: 'item', itemKind: 'file', body: files.join('\n') }
}

export interface DropQueueEntry {
  payload: DropPayload
  queuedAt: number
}

/**
 * Hold a payload until the page is ready. Over 20 payloads the oldest goes, and the count is kept so
 * the app can say what was lost.
 */
export function queueDrop(
  queue: DropQueueEntry[],
  payload: DropPayload,
  now: number,
): { queue: DropQueueEntry[]; dropped: number } {
  const next = [...queue, { payload, queuedAt: now }]
  let dropped = 0
  while (next.length > DROP_QUEUE_MAX) {
    next.shift()
    dropped += 1
  }
  return { queue: next, dropped }
}

/** Send what is still fresh when the page signals ready; anything older than a minute is dropped. */
export function drainDrops(
  queue: DropQueueEntry[],
  now: number,
): { send: DropPayload[]; dropped: number } {
  const send: DropPayload[] = []
  let dropped = 0
  for (const entry of queue) {
    if (now - entry.queuedAt > DROP_QUEUE_TTL_MS) dropped += 1
    else send.push(entry.payload)
  }
  return { send, dropped }
}

/**
 * The tray item (rule 5): clipboard text becomes a text item, a clipboard file list becomes a file
 * item, and an empty clipboard is refused rather than opening an empty box.
 */
export function trayClipboard(text: string | null, files: string[]): DropOutcome {
  const trimmed = typeof text === 'string' ? text.trim() : ''
  if (trimmed.length > 0) {
    const lone = /^https?:\/\/\S+$/i.test(trimmed)
    return { kind: 'item', itemKind: lone ? 'link' : 'text', body: trimmed }
  }
  const named = files.filter((file) => file.trim().length > 0)
  if (named.length === 0) return { kind: 'refuse', reason: 'empty' }
  if (named.length > DROP_MAX_FILES) return { kind: 'refuse', reason: 'too-many-files' }
  return { kind: 'item', itemKind: 'file', body: named.join('\n') }
}
