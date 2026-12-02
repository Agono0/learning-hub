/**
 * WDW-005: tabs for open documents, with a limit, reordering and a restore on
 * launch that does not reopen a document that has since been deleted.
 */
export interface Tab {
  documentId: string
  title: string
}

export const TAB_LIMIT = 10

export interface TabsState {
  tabs: Tab[]
  activeId: string | null
}

export function openTab(state: TabsState, tab: Tab, limit = TAB_LIMIT): TabsState {
  if (state.tabs.some((t) => t.documentId === tab.documentId)) {
    return { ...state, activeId: tab.documentId }
  }
  // At the limit the oldest tab makes room, because refusing to open the
  // document the reader just asked for is the wrong answer.
  const tabs = [...state.tabs, tab].slice(-Math.max(1, limit))
  return { tabs, activeId: tab.documentId }
}

export function closeTab(state: TabsState, documentId: string): TabsState {
  const index = state.tabs.findIndex((t) => t.documentId === documentId)
  if (index === -1) return state
  const tabs = state.tabs.filter((t) => t.documentId !== documentId)
  if (state.activeId !== documentId) return { ...state, tabs }
  const next = tabs[Math.min(index, tabs.length - 1)]
  return { tabs, activeId: next?.documentId ?? null }
}

export function closeOtherTabs(state: TabsState, documentId: string): TabsState {
  const tab = state.tabs.find((t) => t.documentId === documentId)
  if (!tab) return state
  return { tabs: [tab], activeId: tab.documentId }
}

export function reorderTab(state: TabsState, documentId: string, toIndex: number): TabsState {
  const index = state.tabs.findIndex((t) => t.documentId === documentId)
  if (index === -1) return state
  const tabs = [...state.tabs]
  const [moved] = tabs.splice(index, 1)
  tabs.splice(Math.min(Math.max(0, toIndex), tabs.length), 0, moved!)
  return { ...state, tabs }
}

/**
 * Rule 4: restore what is still there. A document that has been deleted since
 * the app closed is dropped from the tab list rather than opening an error.
 */
export function restoreTabs(saved: TabsState, existingDocumentIds: string[]): TabsState {
  const known = new Set(existingDocumentIds)
  const tabs = saved.tabs.filter((t) => known.has(t.documentId))
  const activeId =
    saved.activeId && tabs.some((t) => t.documentId === saved.activeId)
      ? saved.activeId
      : (tabs[0]?.documentId ?? null)
  return { tabs, activeId }
}
