/**
 * Recently opened and pinned items (spec 16.29 PAL-005). Pure list rules; the web layer stores the
 * result locally.
 *
 * Rules applied here:
 * - Recent holds 20, newest first; opening an item again moves it to the front (rules 1 and 4).
 * - Removing from the list never touches the item itself (rule 2); a removed item comes back the
 *   next time it is opened.
 * - Pins hold 20 and keep the order they were pinned in. A pinned item also stays out of the
 *   recent rows so it is not shown twice. Pins are local in this slice; syncing them needs a
 *   table, which is not part of this change (rule 3).
 * - Private items never show in the list while the app is locked (rule 5).
 */
export const RECENT_MAX = 20
export const PINNED_MAX = 20

export type RecentKind = 'page' | 'course' | 'lesson' | 'bank' | 'route'

export interface RecentItem {
  /** Namespaced and stable, e.g. `course:7` or `route:/review`. Never derived from the title. */
  id: string
  kind: RecentKind
  /** Same-app path that opens the item. */
  path: string
  title: string
  openedAt: number
  /** A private item is hidden from the list while locked. */
  private?: boolean
}

export interface RecentState {
  recent: RecentItem[]
  pinned: RecentItem[]
}

export const EMPTY_RECENT: RecentState = { recent: [], pinned: [] }

/** Record an open. A pinned item keeps its pin and gets a fresh time; it does not enter `recent`. */
export function recordOpen(state: RecentState, item: RecentItem): RecentState {
  const pinnedAt = state.pinned.findIndex((p) => p.id === item.id)
  if (pinnedAt >= 0) {
    const pinned = state.pinned.slice()
    pinned[pinnedAt] = { ...item }
    return { recent: state.recent.filter((r) => r.id !== item.id), pinned }
  }
  const rest = state.recent.filter((r) => r.id !== item.id)
  return { recent: [item, ...rest].slice(0, RECENT_MAX), pinned: state.pinned }
}

export type RecentPinResult =
  { ok: true; state: RecentState } | { ok: false; reason: 'full' | 'unknown' }

/** Pin an item that is in the recent list (or already pinned). Pinning twice changes nothing. */
export function pinRecent(state: RecentState, id: string): RecentPinResult {
  if (state.pinned.some((p) => p.id === id)) return { ok: true, state }
  const item = state.recent.find((r) => r.id === id)
  if (!item) return { ok: false, reason: 'unknown' }
  if (state.pinned.length >= PINNED_MAX) return { ok: false, reason: 'full' }
  return {
    ok: true,
    state: { recent: state.recent.filter((r) => r.id !== id), pinned: [...state.pinned, item] },
  }
}

/** Unpin: the item goes back to the recent list at the place its time gives it. */
export function unpinRecent(state: RecentState, id: string): RecentState {
  const item = state.pinned.find((p) => p.id === id)
  if (!item) return state
  const recent = [...state.recent, item]
    .sort((a, b) => b.openedAt - a.openedAt)
    .slice(0, RECENT_MAX)
  return { recent, pinned: state.pinned.filter((p) => p.id !== id) }
}

/** Remove from the list. The item itself is not deleted anywhere. */
export function removeFromList(state: RecentState, id: string): RecentState {
  return {
    recent: state.recent.filter((r) => r.id !== id),
    pinned: state.pinned.filter((p) => p.id !== id),
  }
}

/** What the home list shows. While locked, private items are left out of both lists. */
export function visibleLists(state: RecentState, opts: { locked: boolean }): RecentState {
  if (!opts.locked) return state
  return {
    recent: state.recent.filter((r) => !r.private),
    pinned: state.pinned.filter((p) => !p.private),
  }
}

const KINDS: readonly RecentKind[] = ['page', 'course', 'lesson', 'bank', 'route']

function parseItem(o: unknown): RecentItem | null {
  if (typeof o !== 'object' || o === null) return null
  const r = o as Partial<RecentItem>
  if (typeof r.id !== 'string' || r.id.length === 0 || r.id.length > 200) return null
  if (!KINDS.includes(r.kind as RecentKind)) return null
  if (typeof r.path !== 'string' || r.path[0] !== '/' || r.path[1] === '/' || r.path.length > 2048)
    return null
  if (typeof r.title !== 'string' || typeof r.openedAt !== 'number' || !Number.isFinite(r.openedAt))
    return null
  const item: RecentItem = {
    id: r.id,
    kind: r.kind as RecentKind,
    path: r.path,
    title: r.title.slice(0, 200),
    openedAt: r.openedAt,
  }
  if (r.private === true) item.private = true
  return item
}

export function serializeRecent(state: RecentState): string {
  return JSON.stringify({ v: 1, recent: state.recent, pinned: state.pinned })
}

/** Parse stored lists; bad rows are dropped, duplicates keep the first, caps are enforced. */
export function parseRecent(raw: string | null | undefined): RecentState {
  if (!raw) return EMPTY_RECENT
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return EMPTY_RECENT
  }
  if (typeof data !== 'object' || data === null) return EMPTY_RECENT
  const rec = data as { v?: unknown; recent?: unknown; pinned?: unknown }
  if (rec.v !== 1) return EMPTY_RECENT
  const seen = new Set<string>()
  const take = (list: unknown, max: number): RecentItem[] => {
    if (!Array.isArray(list)) return []
    const out: RecentItem[] = []
    for (const e of list) {
      const item = parseItem(e)
      if (!item || seen.has(item.id)) continue
      seen.add(item.id)
      out.push(item)
      if (out.length >= max) break
    }
    return out
  }
  const pinned = take(rec.pinned, PINNED_MAX)
  const recent = take(rec.recent, RECENT_MAX).sort((a, b) => b.openedAt - a.openedAt)
  return { recent, pinned }
}
