/**
 * In-app navigation history (spec 16.29 PAL-003). Pure: the web layer feeds it route changes and
 * keeps the result in local storage.
 *
 * Rules applied here:
 * - The history holds 50 entries; the oldest drop first (rule 1).
 * - Back keeps the entry's scroll position so the screen can restore it (rule 2).
 * - Going back and then opening something new clears the forward entries; going forward after a
 *   back works until then (rule 3).
 * - The history is local and parses defensively; anything that is not a same-app path is dropped
 *   (rule 4).
 * - In private mode nothing is recorded and nothing is kept (rule 5).
 * - Opening the page you are already on replaces its entry instead of adding a second one.
 */
export const NAV_HISTORY_MAX = 50

export interface NavEntry {
  /** A same-app path with its query, e.g. `/courses/course?id=7`. */
  path: string
  /** Vertical scroll offset in CSS pixels when the person left the entry. */
  scrollY: number
  /** Epoch ms of the visit. */
  at: number
}

export interface NavHistory {
  entries: NavEntry[]
  /** Index of the current entry, or -1 when empty. */
  index: number
}

export const EMPTY_NAV_HISTORY: NavHistory = { entries: [], index: -1 }

/** Only a path inside this app: starts with one slash, no scheme, no second slash, no control characters. */
export function isAppPath(path: unknown): path is string {
  if (typeof path !== 'string' || path.length === 0 || path.length > 2048) return false
  if (path[0] !== '/' || path[1] === '/' || path[1] === '\\') return false
  // eslint-disable-next-line no-control-regex
  return !/[\u0000-\u001f\u007f\\]/.test(path)
}

export interface VisitOptions {
  now: number
  /** Private mode records nothing (rule 5). */
  privateMode?: boolean
}

/** Record a route change. Returns the same object when nothing changes. */
export function visit(history: NavHistory, path: string, opts: VisitOptions): NavHistory {
  if (opts.privateMode) return history
  if (!isAppPath(path)) return history
  const current = history.entries[history.index]
  if (current && current.path === path) return history
  const kept = history.entries.slice(0, history.index + 1)
  kept.push({ path, scrollY: 0, at: opts.now })
  const entries = kept.length > NAV_HISTORY_MAX ? kept.slice(kept.length - NAV_HISTORY_MAX) : kept
  return { entries, index: entries.length - 1 }
}

/** Remember where the current entry was scrolled to before leaving it. */
export function recordScroll(history: NavHistory, scrollY: number): NavHistory {
  const current = history.entries[history.index]
  if (!current || !Number.isFinite(scrollY)) return history
  const y = Math.max(0, Math.round(scrollY))
  if (y === current.scrollY) return history
  const entries = history.entries.slice()
  entries[history.index] = { ...current, scrollY: y }
  return { entries, index: history.index }
}

export const canGoBack = (h: NavHistory): boolean => h.index > 0
export const canGoForward = (h: NavHistory): boolean => h.index >= 0 && h.index < h.entries.length - 1

export interface NavMove {
  history: NavHistory
  /** The entry to open, or null when there was nowhere to go. */
  target: NavEntry | null
}

export function goBack(h: NavHistory): NavMove {
  if (!canGoBack(h)) return { history: h, target: null }
  const index = h.index - 1
  return { history: { entries: h.entries, index }, target: h.entries[index] ?? null }
}

export function goForward(h: NavHistory): NavMove {
  if (!canGoForward(h)) return { history: h, target: null }
  const index = h.index + 1
  return { history: { entries: h.entries, index }, target: h.entries[index] ?? null }
}

/**
 * A route change the app caused by going back or forward must not be recorded as a new visit.
 * The caller sets the path it is about to open as `pending`; `settle` says whether a pathname
 * change was that move (and so already recorded) or a fresh visit.
 */
export function isPendingMove(history: NavHistory, pending: string | null, path: string): boolean {
  if (pending === null || pending !== path) return false
  return history.entries[history.index]?.path === path
}

export function serializeNavHistory(h: NavHistory): string {
  return JSON.stringify({ v: 1, index: h.index, entries: h.entries })
}

/** Parse stored history. Corrupt or foreign data gives an empty history, never an error. */
export function parseNavHistory(raw: string | null | undefined): NavHistory {
  if (!raw) return EMPTY_NAV_HISTORY
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return EMPTY_NAV_HISTORY
  }
  if (typeof data !== 'object' || data === null) return EMPTY_NAV_HISTORY
  const rec = data as { v?: unknown; index?: unknown; entries?: unknown }
  if (rec.v !== 1 || !Array.isArray(rec.entries)) return EMPTY_NAV_HISTORY
  const entries: NavEntry[] = []
  let index = typeof rec.index === 'number' ? rec.index : -1
  rec.entries.forEach((e, i) => {
    const o = e as Partial<NavEntry> | null
    if (o && isAppPath(o.path) && typeof o.at === 'number' && Number.isFinite(o.at)) {
      const scrollY = typeof o.scrollY === 'number' && o.scrollY >= 0 ? Math.round(o.scrollY) : 0
      entries.push({ path: o.path, scrollY, at: o.at })
    } else if (i <= index) {
      index -= 1
    }
  })
  const capped = entries.length > NAV_HISTORY_MAX ? entries.length - NAV_HISTORY_MAX : 0
  const kept = entries.slice(capped)
  index -= capped
  if (kept.length === 0) return EMPTY_NAV_HISTORY
  return { entries: kept, index: Math.min(Math.max(index, 0), kept.length - 1) }
}

/** Screens whose visits are never kept: the history, recents and pins skip them (rule 5). */
export const PRIVATE_ROUTE_PREFIXES: readonly string[] = [
  '/private-vault',
  '/vault-health',
  '/settings/vault-metadata',
]

export function isPrivateRoute(path: string): boolean {
  const base = path.split('?')[0] ?? path
  return PRIVATE_ROUTE_PREFIXES.some((p) => base === p || base.startsWith(`${p}/`))
}
