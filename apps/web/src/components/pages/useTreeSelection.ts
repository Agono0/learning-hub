'use client'
import { useCallback, useRef, useState } from 'react'
import {
  EMPTY_SELECTION,
  clearSelection,
  selectAllVisible,
  selectRange,
  shouldAnnounce,
  toggleRow,
  type SelectionResult,
  type TreeSelection,
} from '@learning-hub/core/pages/index'

/**
 * The page tree's selection state (spec 04.31 PGS-420 and PGS-425).
 *
 * Every transition is a call into `tree-selection`: the limit, the shift range in visual order, the
 * anchor, and the announcement throttle are that module's rules, not this hook's. The hook adds the
 * two things a component owns: the visible row order the range needs, and the announcement count.
 */
export function useTreeSelection() {
  const [selection, setSelection] = useState<TreeSelection>(EMPTY_SELECTION)
  /** The cap that was hit, so the bar can say which limit stopped the click. */
  const [limit, setLimit] = useState<number | null>(null)
  /** The count to announce, or null when nothing new should be said. */
  const [announceCount, setAnnounceCount] = useState<number | null>(null)
  const visible = useRef<readonly string[]>([])
  const announcedAt = useRef<number | null>(null)

  const apply = useCallback((result: SelectionResult) => {
    if (!result.ok) {
      setLimit(result.limit)
      return
    }
    setLimit(null)
    setSelection(result.selection)
    const now = Date.now()
    if (shouldAnnounce(announcedAt.current, now)) {
      announcedAt.current = now
      setAnnounceCount(result.selection.selected.length)
    }
  }, [])

  /** The tree publishes the rows it is showing, in visual order, for the range and select-all. */
  const setVisibleRows = useCallback((ids: readonly string[]) => {
    visible.current = ids
  }, [])

  const toggle = useCallback((id: string) => apply(toggleRow(selection, id)), [apply, selection])
  const range = useCallback(
    (id: string) => apply(selectRange(selection, visible.current, id)),
    [apply, selection],
  )
  const selectAll = useCallback(() => apply(selectAllVisible(visible.current)), [apply])
  const clear = useCallback(() => {
    setSelection(clearSelection())
    setLimit(null)
    setAnnounceCount(0)
  }, [])

  return {
    selection,
    selected: selection.selected,
    limit,
    announceCount,
    setVisibleRows,
    toggle,
    range,
    selectAll,
    clear,
  }
}
