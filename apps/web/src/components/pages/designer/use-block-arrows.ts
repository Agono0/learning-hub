'use client'

/**
 * Moving the selected block with the arrow keys (DSG-11700 and DSG-11701).
 *
 * The hook binds one keydown handler to the page: ArrowUp and ArrowDown move the selected block one
 * place, a held key and a press inside a text field are ignored, and the page keeps the moved block
 * in view by scrolling the least it can. The move itself is the core's moveBlock, so the first block
 * never wraps to the end, the last never wraps to the start, and only the moved key changes. What
 * moved is announced politely, in the person's language.
 */
import { useCallback, useMemo, useState } from 'react'
import { moveBlock, shouldIgnoreKey, type MoveDirection } from '@learning-hub/core/blocks/move'
import type { Positioned } from '@learning-hub/core/blocks/order'

export interface BlockArrowsResult {
  onKeyDown: (event: React.KeyboardEvent) => void
  announcement: { key: string; params: Record<string, string> } | null
}

export function useBlockArrows({
  siblings,
  selectedId,
  selectedName,
  onMove,
}: {
  siblings: readonly Positioned[]
  selectedId: string | null
  selectedName: string
  onMove: (id: string, position: string, index: number) => void
}): BlockArrowsResult {
  const [announcement, setAnnouncement] = useState<{
    key: string
    params: Record<string, string>
  } | null>(null)

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      if (shouldIgnoreKey(event)) return
      if (!selectedId) return
      const direction: MoveDirection = event.key === 'ArrowUp' ? 'up' : 'down'
      const result = moveBlock(siblings, selectedId, direction)
      event.preventDefault()
      if (!result.moved || !result.position) return
      onMove(selectedId, result.position, result.index)
      setAnnouncement({
        key: direction === 'up' ? 'designer.move.up' : 'designer.move.down',
        params: { name: selectedName },
      })
    },
    [siblings, selectedId, selectedName, onMove],
  )

  return useMemo(() => ({ onKeyDown, announcement }), [onKeyDown, announcement])
}

/** Rule 1 of DSG-11701: the moved block stays on screen, with the least scrolling that shows it. */
export function keepInView(element: HTMLElement | null): void {
  element?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
