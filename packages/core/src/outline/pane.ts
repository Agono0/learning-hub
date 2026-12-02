/**
 * OTL-002: the contents pane. Which entries are open, which one is current, the
 * keyboard tree attributes, the remembered state, and the side the pane sits on.
 */
import { entryAtPage, entryAtWord } from './build'
import type { OutlineEntry } from './types'

export const PANE_STATE_VERSION = 1

export interface PaneState {
  expanded: string[]
  selectedId?: string
  scrollTop?: number
}

export function toggleExpanded(state: PaneState, id: string): PaneState {
  const open = state.expanded.includes(id)
  return {
    ...state,
    expanded: open ? state.expanded.filter((x) => x !== id) : [...state.expanded, id],
  }
}

/** Open every ancestor of `id`, so a jump from a search result shows the entry. */
export function expandPathTo(entries: OutlineEntry[], id: string): string[] {
  const path: string[] = []
  const walk = (list: OutlineEntry[], ancestors: string[]): boolean => {
    for (const entry of list) {
      if (entry.id === id) {
        path.push(...ancestors)
        return true
      }
      if (walk(entry.children, [...ancestors, entry.id])) return true
    }
    return false
  }
  walk(entries, [])
  return path
}

export interface CurrentPosition {
  page?: number
  word?: number
}

/** OTL-002 rule 1: the highlight follows the reading position. */
export function currentEntryId(entries: OutlineEntry[], position: CurrentPosition): string | null {
  const byPage = position.page !== undefined ? entryAtPage(entries, position.page) : null
  const byWord = position.word !== undefined ? entryAtWord(entries, position.word) : null
  return (byWord ?? byPage)?.id ?? null
}

/** OTL-002 rule 4: the pane remembers which entries were open and where it was. */
export function rememberPane(state: PaneState): string {
  return JSON.stringify({ version: PANE_STATE_VERSION, ...state })
}

export function restorePane(json: string | null | undefined): PaneState | null {
  if (!json) return null
  try {
    const parsed = JSON.parse(json) as Partial<PaneState> & { version?: number }
    if (parsed.version !== PANE_STATE_VERSION || !Array.isArray(parsed.expanded)) return null
    const state: PaneState = {
      expanded: parsed.expanded.filter((x): x is string => typeof x === 'string'),
    }
    if (typeof parsed.selectedId === 'string') state.selectedId = parsed.selectedId
    if (typeof parsed.scrollTop === 'number' && Number.isFinite(parsed.scrollTop)) {
      state.scrollTop = Math.max(0, parsed.scrollTop)
    }
    return state
  } catch {
    return null
  }
}

/** OTL-002 rule 3: the tree roles a keyboard user navigates. */
export function treeItemAttrs(
  entry: OutlineEntry,
  options: { expanded: boolean; selected: boolean },
): Record<string, string | number | boolean> {
  const attrs: Record<string, string | number | boolean> = {
    role: 'treeitem',
    'aria-level': entry.depth,
    'aria-selected': options.selected,
  }
  if (entry.children.length > 0) attrs['aria-expanded'] = options.expanded
  return attrs
}

/** OTL-002 rule 5: in a right to left document the pane mirrors to the other side. */
export function paneSide(direction: 'ltr' | 'rtl'): 'left' | 'right' {
  return direction === 'rtl' ? 'right' : 'left'
}

/** Visible rows: an entry shows when every ancestor is open. */
export function visibleEntries(entries: OutlineEntry[], expanded: string[]): OutlineEntry[] {
  const open = new Set(expanded)
  const out: OutlineEntry[] = []
  const walk = (list: OutlineEntry[]) => {
    for (const entry of list) {
      out.push(entry)
      if (entry.children.length > 0 && open.has(entry.id)) walk(entry.children)
    }
  }
  walk(entries)
  return out
}
