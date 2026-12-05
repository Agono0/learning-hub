'use client'

/**
 * Device-local store for navigation history and the recent and pinned list (spec 16.29 PAL-003,
 * PAL-005). The rules live in `@learning-hub/core/nav`; this file only reads, writes and notifies.
 * Storage failures (private browsing, quota) leave the lists empty and never throw into a screen.
 */
import {
  EMPTY_NAV_HISTORY,
  EMPTY_RECENT,
  goBack,
  goForward,
  isPrivateRoute,
  parseItemLink,
  parseNavHistory,
  parseRecent,
  pinRecent,
  recordOpen,
  recordScroll,
  removeFromList,
  serializeNavHistory,
  serializeRecent,
  unpinRecent,
  visit,
  type NavEntry,
  type NavHistory,
  type RecentPinResult,
  type RecentItem,
  type RecentState,
} from '@learning-hub/core/nav/index'

export const NAV_HISTORY_KEY = 'lh-nav-history-v1'
export const NAV_RECENT_KEY = 'lh-nav-recent-v1'

type Listener = () => void
const listeners = new Set<Listener>()
let historyCache: { raw: string | null; value: NavHistory } | null = null
let recentCache: { raw: string | null; value: RecentState } | null = null

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* quota or private browsing: keep working without persistence */
  }
  historyCache = null
  recentCache = null
  listeners.forEach((l) => l())
}

export function subscribeNav(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === NAV_HISTORY_KEY || e.key === NAV_RECENT_KEY) {
      historyCache = null
      recentCache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Stable snapshots: the same object until storage changes, as useSyncExternalStore requires. */
export function getHistorySnapshot(): NavHistory {
  if (typeof window === 'undefined') return EMPTY_NAV_HISTORY
  const raw = read(NAV_HISTORY_KEY)
  if (historyCache && historyCache.raw === raw) return historyCache.value
  historyCache = { raw, value: parseNavHistory(raw) }
  return historyCache.value
}

export function getRecentSnapshot(): RecentState {
  if (typeof window === 'undefined') return EMPTY_RECENT
  const raw = read(NAV_RECENT_KEY)
  if (recentCache && recentCache.raw === raw) return recentCache.value
  recentCache = { raw, value: parseRecent(raw) }
  return recentCache.value
}

export const serverHistorySnapshot = (): NavHistory => EMPTY_NAV_HISTORY
export const serverRecentSnapshot = (): RecentState => EMPTY_RECENT

/** The path the shell is about to open because of back or forward, so it is not recorded again. */
let pendingMove: string | null = null
export const takePendingMove = (): string | null => pendingMove
export const clearPendingMove = (): void => {
  pendingMove = null
}

/** The recent-list id and kind for a path: an item link when it parses as one, else the route. */
export function recentIdentity(path: string): { id: string; kind: RecentItem['kind'] } {
  const link = parseItemLink(path)
  if (link) return { id: `${link.kind}:${link.id}`, kind: link.kind }
  return { id: `route:${path.split('?')[0] ?? path}`, kind: 'route' }
}

/** Record a route change in both lists. Private screens are skipped entirely. */
export function trackRoute(path: string, title: string, now: number = Date.now()): void {
  if (isPrivateRoute(path)) return
  const history = getHistorySnapshot()
  if (pendingMove === path) {
    pendingMove = null
  } else {
    const next = visit(history, path, { now })
    if (next !== history) write(NAV_HISTORY_KEY, serializeNavHistory(next))
  }
  const { id, kind } = recentIdentity(path)
  write(
    NAV_RECENT_KEY,
    serializeRecent(recordOpen(getRecentSnapshot(), { id, kind, path, title, openedAt: now })),
  )
}

/** Step back or forward. Returns the entry to open, or null when there is nowhere to go. */
export function stepHistory(direction: 'back' | 'forward', scrollY: number): NavEntry | null {
  const saved = recordScroll(getHistorySnapshot(), scrollY)
  const move = direction === 'back' ? goBack(saved) : goForward(saved)
  write(NAV_HISTORY_KEY, serializeNavHistory(move.target ? move.history : saved))
  if (move.target) pendingMove = move.target.path
  return move.target
}

export function pinItem(id: string): RecentPinResult {
  const result = pinRecent(getRecentSnapshot(), id)
  if (result.ok) write(NAV_RECENT_KEY, serializeRecent(result.state))
  return result
}

export function unpinItem(id: string): void {
  write(NAV_RECENT_KEY, serializeRecent(unpinRecent(getRecentSnapshot(), id)))
}

export function removeItem(id: string): void {
  write(NAV_RECENT_KEY, serializeRecent(removeFromList(getRecentSnapshot(), id)))
}
