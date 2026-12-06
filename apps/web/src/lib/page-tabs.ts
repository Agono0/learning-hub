/**
 * Pure tab and split-pane model for the page workspace (PR-A, lane 37).
 * State is per workspace: an ordered list of page ids, the active one, and an
 * optional read-only split page. No DOM, no fetching.
 */
export const MAX_TABS = 12
const ID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/

export interface TabsState {
  tabs: string[]
  activeId: string | null
  splitId: string | null
}

export const EMPTY_TABS: TabsState = { tabs: [], activeId: null, splitId: null }

/** Storage key, scoped per workspace. */
export const tabsStorageKey = (workspaceId: string) => `pages-tabs:${workspaceId}`

/** Opens a page in a tab and makes it active. Evicts the oldest inactive tab past MAX_TABS. */
export function openTab(s: TabsState, id: string): TabsState {
  if (!ID_RE.test(id)) return s
  let tabs = s.tabs.includes(id) ? s.tabs : [...s.tabs, id]
  while (tabs.length > MAX_TABS) {
    const drop = tabs.find((t) => t !== id && t !== s.splitId)
    if (!drop) break
    tabs = tabs.filter((t) => t !== drop)
  }
  return { ...s, tabs, activeId: id }
}

/** Closes a tab. The neighbour at the same position becomes active (previous if it was last). */
export function closeTab(s: TabsState, id: string): TabsState {
  const i = s.tabs.indexOf(id)
  if (i < 0) return s
  const tabs = s.tabs.filter((t) => t !== id)
  const activeId = s.activeId === id ? (tabs[Math.min(i, tabs.length - 1)] ?? null) : s.activeId
  const splitId = s.splitId === activeId ? null : s.splitId
  return { tabs, activeId, splitId }
}

/** Activates an open tab. A split showing the same page is closed. */
export function activateTab(s: TabsState, id: string): TabsState {
  if (!s.tabs.includes(id)) return s
  return { ...s, activeId: id, splitId: s.splitId === id ? null : s.splitId }
}

/** Shows a page beside the active one. Refuses the active page itself. */
export function openSplit(s: TabsState, id: string): TabsState {
  if (!ID_RE.test(id) || id === s.activeId) return s
  return { ...s, splitId: id }
}

export function closeSplit(s: TabsState): TabsState {
  return s.splitId === null ? s : { ...s, splitId: null }
}

/** Makes the split page primary and the old primary the split. Both stay open as tabs. */
export function swapSplit(s: TabsState): TabsState {
  if (!s.splitId || !s.activeId) return s
  const tabs = s.tabs.includes(s.splitId) ? s.tabs : [...s.tabs, s.splitId]
  return { tabs, activeId: s.splitId, splitId: s.activeId }
}

/** Drops ids that no longer exist (deleted or moved to another workspace). */
export function pruneTabs(s: TabsState, exists: (id: string) => boolean): TabsState {
  const tabs = s.tabs.filter(exists)
  const activeId = s.activeId && tabs.includes(s.activeId) ? s.activeId : (tabs[0] ?? null)
  const splitId = s.splitId && exists(s.splitId) && s.splitId !== activeId ? s.splitId : null
  return { tabs, activeId, splitId }
}

/** Next tab index for an arrow key. `rtl` swaps left and right. Returns null for other keys. */
export function arrowTarget(
  key: string,
  index: number,
  count: number,
  rtl: boolean,
): number | null {
  if (count <= 0) return null
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return null
  const forward = (key === 'ArrowRight') !== rtl
  return (index + (forward ? 1 : -1) + count) % count
}

export function serializeTabs(s: TabsState): string {
  return JSON.stringify(s)
}

/** Tolerant parse: anything malformed yields the empty state. */
export function parseTabs(raw: string | null): TabsState {
  if (!raw) return EMPTY_TABS
  try {
    const v = JSON.parse(raw) as Partial<TabsState>
    const tabs = Array.isArray(v.tabs)
      ? [
          ...new Set(v.tabs.filter((x): x is string => typeof x === 'string' && ID_RE.test(x))),
        ].slice(0, MAX_TABS)
      : []
    const activeId =
      typeof v.activeId === 'string' && tabs.includes(v.activeId) ? v.activeId : (tabs[0] ?? null)
    const splitId =
      typeof v.splitId === 'string' && ID_RE.test(v.splitId) && v.splitId !== activeId
        ? v.splitId
        : null
    return { tabs, activeId, splitId }
  } catch {
    return EMPTY_TABS
  }
}

/**
 * Take the tab list another window wrote, without moving this window's page. The list and the split
 * come from the other window (so the last writer still wins on those), but the page open here stays
 * open and active: if the other list dropped it, it is appended back, evicting the oldest tab that is
 * neither it nor the split when the cap is hit. A malformed value changes nothing.
 */
export function adoptRemoteTabs(local: TabsState, raw: string | null): TabsState {
  if (raw === null) return local
  const remote = parseTabs(raw)
  if (remote.tabs.length === 0 && local.tabs.length > 0) return local
  const active = local.activeId
  const next = active && !remote.tabs.includes(active) ? openTab(remote, active) : remote
  const splitId = next.splitId && next.splitId !== active ? next.splitId : null
  return { tabs: next.tabs, activeId: active ?? next.activeId, splitId }
}
