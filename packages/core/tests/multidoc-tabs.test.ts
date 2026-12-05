import { describe, expect, it } from 'vitest'
import {
  TAB_LIMIT,
  closeOtherTabs,
  closeTab,
  emptySplit,
  loadWindowState,
  openPane,
  openTab,
  reorderTab,
  restoreTabs,
  restoreWindow,
  saveWindowState,
  scrollPane,
  type SavedWindowState,
  type TabsState,
} from '../src/multidoc'

const tab = (id: string) => ({ documentId: id, title: id.toUpperCase() })

describe('WDW-005 tabs for documents', () => {
  it('opens a tab and makes it active', () => {
    const state = openTab({ tabs: [], activeId: null }, tab('a'))
    expect(state.tabs).toHaveLength(1)
    expect(state.activeId).toBe('a')
  })

  it('opening a document that is already open activates it instead of duplicating', () => {
    const state = openTab(openTab({ tabs: [], activeId: null }, tab('a')), tab('b'))
    const again = openTab(state, tab('a'))
    expect(again.tabs).toHaveLength(2)
    expect(again.activeId).toBe('a')
  })

  it('at the limit the oldest tab makes room for the one just opened', () => {
    let state: TabsState = { tabs: [], activeId: null }
    for (let i = 0; i < TAB_LIMIT; i += 1) state = openTab(state, tab(`d${i}`))
    state = openTab(state, tab('new'))
    expect(state.tabs).toHaveLength(TAB_LIMIT)
    expect(state.tabs[0]!.documentId).toBe('d1')
    expect(state.activeId).toBe('new')
  })

  it('closing the active tab activates its neighbour', () => {
    let state: TabsState = { tabs: [], activeId: null }
    for (const id of ['a', 'b', 'c']) state = openTab(state, tab(id))
    const closed = closeTab(state, 'b')
    expect(closed.tabs.map((t) => t.documentId)).toEqual(['a', 'c'])
    expect(closed.activeId).toBe('c')
  })

  it('closing the last tab leaves nothing active', () => {
    const state = openTab({ tabs: [], activeId: null }, tab('a'))
    expect(closeTab(state, 'a')).toEqual({ tabs: [], activeId: null })
  })

  it('close others keeps only the chosen tab', () => {
    let state: TabsState = { tabs: [], activeId: null }
    for (const id of ['a', 'b', 'c']) state = openTab(state, tab(id))
    const only = closeOtherTabs(state, 'b')
    expect(only.tabs.map((t) => t.documentId)).toEqual(['b'])
    expect(only.activeId).toBe('b')
  })

  it('reorders a tab to a new position', () => {
    let state: TabsState = { tabs: [], activeId: null }
    for (const id of ['a', 'b', 'c']) state = openTab(state, tab(id))
    expect(reorderTab(state, 'c', 0).tabs.map((t) => t.documentId)).toEqual(['c', 'a', 'b'])
  })

  it('restores the tabs whose documents still exist and drops the ones that do not', () => {
    const saved: TabsState = { tabs: [tab('a'), tab('gone'), tab('c')], activeId: 'gone' }
    const restored = restoreTabs(saved, ['a', 'c'])
    expect(restored.tabs.map((t) => t.documentId)).toEqual(['a', 'c'])
    expect(restored.activeId).toBe('a')
  })
})

describe('WDW-006 window state restore', () => {
  const saved = (): SavedWindowState[] => []

  it('saves per device and keeps the other device', () => {
    let states = saveWindowState(
      saved(),
      { deviceId: 'ipad', split: emptySplit(), linkMode: 'off' },
      'now',
    )
    states = saveWindowState(
      states,
      { deviceId: 'laptop', split: emptySplit(), linkMode: 'page' },
      'later',
    )
    expect(states).toHaveLength(2)
    expect(loadWindowState(states, 'ipad')!.linkMode).toBe('off')
  })

  it('replaces the state for the same device rather than adding a second', () => {
    let states = saveWindowState(
      saved(),
      { deviceId: 'ipad', split: emptySplit(), linkMode: 'off' },
      'now',
    )
    states = saveWindowState(
      states,
      { deviceId: 'ipad', split: emptySplit(), linkMode: 'page' },
      'later',
    )
    expect(states).toHaveLength(1)
    expect(states[0]!.savedAt).toBe('later')
  })

  it('restores a layout whose documents still exist, with their scroll', () => {
    let split = openPane(openPane(emptySplit(), 'a'), 'b')
    split = scrollPane(split, 'left', 0.3)
    const restored = restoreWindow({ deviceId: 'ipad', split, linkMode: 'page' }, ['a', 'b'])
    expect(restored.split.left!.documentId).toBe('a')
    expect(restored.split.left!.scroll).toBeCloseTo(0.3, 10)
    expect(restored.droppedSides).toEqual([])
    expect(restored.linkMode).toBe('page')
  })

  it('drops a pane whose document is gone and turns linking off with it', () => {
    const split = openPane(openPane(emptySplit(), 'a'), 'gone')
    const restored = restoreWindow({ deviceId: 'ipad', split, linkMode: 'heading' }, ['a'])
    expect(restored.split.right).toBeNull()
    expect(restored.droppedSides).toEqual(['right'])
    expect(restored.split.focused).toBe('left')
    expect(restored.linkMode).toBe('off')
  })

  it('returns a clean layout when both documents are gone', () => {
    const split = openPane(openPane(emptySplit(), 'gone'), 'also-gone')
    const restored = restoreWindow({ deviceId: 'ipad', split, linkMode: 'page' }, [])
    expect(restored.split.left).toBeNull()
    expect(restored.split.right).toBeNull()
    expect(restored.droppedSides.sort()).toEqual(['left', 'right'])
  })
})
