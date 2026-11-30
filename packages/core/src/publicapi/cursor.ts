/**
 * Opaque pagination cursors (WHK-005, PAPI-006; spec 14.6/14.7).
 *
 * A cursor encodes the last seen (time, id) pair and a version tag. It is opaque to the
 * client and checked on the way in, so a tampered or foreign cursor is a 422, never a
 * strange page. Ordering is by time then id, which is total even for equal times.
 */
import { toBase64Url, utf8 } from '../crypto-sync'

export interface CursorPos {
  t: number
  id: string
}

export function encodeCursor(pos: CursorPos): string {
  return toBase64Url(utf8(`c1|${pos.t}|${pos.id}`))
}

export function decodeCursor(raw: string): CursorPos | null {
  let text: string
  try {
    const b64 = raw.replace(/-/g, '+').replace(/_/g, '/')
    text = new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
  const parts = text.split('|')
  if (parts.length < 3 || parts[0] !== 'c1') return null
  const t = Number(parts[1])
  const id = parts.slice(2).join('|')
  return Number.isFinite(t) && id !== '' ? { t, id } : null
}

/** Page over an already sorted list (time asc, id asc). `limit` is clamped to 1..100. */
export function pageAfter<T extends { id: string; t: number }>(
  items: readonly T[],
  cursor: string | undefined,
  limit: number,
): { items: T[]; next: string | null } | { error: 'bad_cursor' } {
  const n = Math.min(100, Math.max(1, Math.floor(limit)))
  let start = 0
  if (cursor !== undefined) {
    const pos = decodeCursor(cursor)
    if (!pos) return { error: 'bad_cursor' }
    start = items.findIndex((i) => i.t > pos.t || (i.t === pos.t && i.id > pos.id))
    if (start === -1) start = items.length
  }
  const slice = items.slice(start, start + n)
  const last = slice[slice.length - 1]
  const more = start + n < items.length
  return { items: slice, next: more && last ? encodeCursor({ t: last.t, id: last.id }) : null }
}
